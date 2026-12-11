import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("renders the real not-found and offline states in both languages", async ({ page, context, baseURL }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const missing = "/missing-application-page";
  expect((await page.goto(missing))?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();

  await context.addCookies([{ name: "schoolsoft-locale", value: "pt-PT", url: baseURL! }]);
  expect((await page.reload())?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Página não encontrada" })).toBeVisible();
  await expect(page.getByRole("main")).toHaveAttribute("lang", "pt-PT");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  const audit = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(audit.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) }))).toEqual([]);

  try {
    await context.setOffline(true);
    await expect(page.getByRole("status")).toHaveText("Está offline. Volte a ligar-se para continuar.");
  } finally {
    await context.setOffline(false);
  }
  await expect(page.getByText("Está offline. Volte a ligar-se para continuar.")).toHaveCount(0);
  await page.getByRole("link", { name: "Voltar ao SchoolSoft" }).click();
  await expect(page.getByRole("heading", { name: "Iniciar sessão" })).toBeVisible();
});

async function listen(server: Server) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return (server.address() as AddressInfo).port;
}

test("localizes server and workspace states when the upstream API fails", async ({ browser }) => {
  let recovered = false;
  let workspaceRequests = 0;
  const api = createServer((request, response) => {
    response.setHeader("Content-Type", "application/json");
    if (request.url === "/v1/workspace") {
      workspaceRequests++;
      response.end(JSON.stringify({
        viewer: { id: "fixture-user", name: "Synthetic Tester", email: "fixture@example.com" },
        organizations: [],
      }));
    } else if (request.url === "/v1/organizations/access-denied/overview") {
      response.writeHead(403).end();
    } else if (recovered) {
      response.end(JSON.stringify({
        organization: { id: "fixture-school", name: "Recovered School", slug: "retry-school" },
        role: "owner", memberCount: 1, canSendNotification: true,
      }));
    } else {
      response.writeHead(500).end(JSON.stringify({ detail: "Internal fixture detail" }));
    }
  });
  const reservation = createServer();
  const frontendPort = await listen(reservation);
  await new Promise<void>((resolve) => { reservation.close(() => resolve()); });
  const apiPort = await listen(api);
  const origin = `http://127.0.0.1:${frontendPort}`;
  const frontend = spawn(process.execPath, [
    "node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(frontendPort),
  ], {
    env: {
      ...process.env, API_ORIGIN: `http://127.0.0.1:${apiPort}`, WEB_ORIGIN: origin,
      SENTRY_DSN: "", NEXT_PUBLIC_SENTRY_DSN: "",
    },
    stdio: "ignore",
  });
  const context = await browser.newContext();

  try {
    await expect.poll(async () => (await fetch(origin).catch(() => null))?.status, { timeout: 15_000 }).toBe(200);
    await context.addCookies([{ name: "schoolsoft-locale", url: origin, value: "pt-PT" }]);
    const page = await context.newPage();
    await page.goto(origin);
    await expect(page.getByRole("heading", { name: "Iniciar sessão" })).toBeVisible();
    expect(workspaceRequests).toBe(0);
    await expect(page.locator("form")).toHaveAttribute("method", "post");
    await page.getByRole("textbox", { name: "Identificador de acesso" }).fill("fixture@example.com");
    await page.getByLabel("Palavra-passe", { exact: true }).fill("browser-sign-in-password");
    await page.getByRole("button", { name: "Iniciar sessão" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(
      "O SchoolSoft está temporariamente indisponível. Tente novamente dentro de momentos.",
    );
    await expect(page.getByText("Internal fixture detail")).toHaveCount(0);

    await context.addCookies([{ name: "schoolsoft.session_token", url: origin, value: "fixture-session" }]);
    await page.goto(origin);
    await expect(page.getByText("As suas organizações aparecem aqui quando criar uma ou aderir a uma.")).toBeVisible();

    expect((await page.goto(`${origin}/org/access-denied`))?.status()).toBe(403);
    await expect(page.getByRole("heading", { name: "Acesso negado" })).toBeVisible();

    expect((await page.goto(`${origin}/org/retry-school`))?.status()).toBe(500);
    await expect(page.getByRole("heading", { name: "O SchoolSoft está temporariamente indisponível" })).toBeVisible();
    await expect(page.getByText("Internal fixture detail")).toHaveCount(0);
    recovered = true;
    await page.getByRole("button", { name: "Tentar novamente" }).click();
    await expect(page.getByRole("heading", { name: "Recovered School" })).toBeVisible();

    const overview = "**/api/organizations/retry-school/overview";
    const pending = Promise.withResolvers<void>();
    await page.route(overview, async (route) => {
      await pending.promise;
      await route.fulfill({ status: 500, body: "Internal fixture detail" });
    });
    const refresh = page.getByRole("button", { name: "Atualizar visão geral" });
    try {
      await refresh.click();
      await expect(page.getByRole("status")).toHaveText("A atualizar a visão geral da organização…");
    } finally {
      pending.resolve();
    }
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(
      "Não foi possível atualizar a visão geral da organização. Tente novamente.",
    );
    await expect(page.getByText("Internal fixture detail")).toHaveCount(0);

    await page.unroute(overview);
    const refreshed = page.waitForResponse((response) =>
      response.url().endsWith("/api/organizations/retry-school/overview") && response.ok(),
    );
    await refresh.click();
    await refreshed;
    const workspace = page.getByRole("main");
    await expect(workspace.getByRole("alert")).toHaveCount(0);
    await expect(workspace.getByText("Organization member", { exact: true })).toBeVisible();

    await page.route(overview, (route) => route.fulfill({ status: 403 }));
    await refresh.click();
    await expect(workspace.getByRole("heading", { name: "Acesso negado" })).toBeVisible();
    await expect(workspace.getByText("Recovered School", { exact: true })).toHaveCount(0);
  } finally {
    await context.close();
    frontend.kill();
    api.closeAllConnections();
    api.close();
  }
});
