import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const password = "browser-test-password-123!";

function seedUser(email: string) {
  execFileSync(process.execPath, ["dist/dev/seed.js"], {
    cwd: resolve(process.env.SCHOOLSOFT_BACKEND_PATH ?? "../backend"),
    env: {
      ...process.env,
      APP_ENV: "test",
      EMAIL_MODE: "preview",
      DATABASE_URL: process.env.DATABASE_URL ?? "postgresql://schoolsoft:schoolsoft@127.0.0.1:54329/schoolsoft",
      REDIS_URL: process.env.REDIS_URL ?? "redis://127.0.0.1:56379",
      BETTER_AUTH_SECRET: "browser-tests-only-secret-with-at-least-32-characters",
      WEB_ORIGIN: "http://localhost:3000",
      SCHOOLSOFT_SEED_CLIENT_EMAIL: email,
      SCHOOLSOFT_SEED_CLIENT_NAME: "Browser Tester",
      SCHOOLSOFT_SEED_CLIENT_PASSWORD: password,
    },
    stdio: "pipe",
  });
}

async function signIn(page: Page, email: string, portuguese = false) {
  await page.getByLabel(portuguese ? "Identificador de acesso" : "Sign-in ID").fill(email);
  await page.getByLabel(portuguese ? "Palavra-passe" : "Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: portuguese ? "Iniciar sessão" : "Sign in", exact: true }).click();
}

async function signInSeededUser(page: Page, email: string) {
  seedUser(email);
  await page.goto("/");
  await signIn(page, email);
  await expect(page.getByRole("heading", { name: "Schools", exact: true })).toBeVisible();
}

async function createOrganization(page: Page, name: string, slug: string) {
  await page.getByLabel("Organization name").fill(name);
  await page.getByLabel("Organization slug").fill(slug);
  await page.getByRole("button", { name: "Create organization", exact: true }).click();
  await expect(page).toHaveURL(`/org/${slug}`);
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
}

test("signs in, switches organizations, refreshes overview and previews a notification", async ({ page }) => {
  const id = randomUUID().slice(0, 12);
  const email = `owner-${id}@example.com`;
  await signInSeededUser(page, email);
  await createOrganization(page, "North School", `north-${id}`);

  await expect(page.getByText("Organization member", { exact: true })).toBeVisible();
  await expect(page.getByText("Owner", { exact: true })).toBeVisible();
  const refresh = page.waitForResponse(`**/api/organizations/north-${id}/overview`);
  await page.getByRole("button", { name: "Refresh overview" }).click();
  expect((await refresh).ok()).toBe(true);

  await page.getByRole("button", { name: "Send test email" }).click();
  await expect(page.getByRole("status")).toContainText("Preview completed");
  await page.getByRole("button", { name: "Send test email" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Wait a minute");

  await page.getByRole("link", { name: "All schools" }).click();
  await createOrganization(page, "South School", `south-${id}`);
  await page.getByRole("link", { name: "All schools" }).click();
  await page.getByRole("link", { name: /North School/ }).click();
  await expect(page).toHaveURL(`/s/north-${id}`);
  await expect(page.getByRole("heading", { name: "North School" })).toBeVisible();

  await page.getByRole("button", { name: "Account" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await expect(page).toHaveURL(`/s/north-${id}`);
  await page.goto("/");
  for (const rememberMe of [false, true]) {
    await page.getByLabel("Sign-in ID").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(password);
    if (rememberMe) await page.getByRole("checkbox", { name: "Remember me" }).press("Space");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByRole("link", { name: /North School/ })).toBeVisible();

    const sessionCookie = (await page.context().cookies()).find(({ name }) => name.endsWith(".session_token"));
    expect(sessionCookie?.httpOnly).toBe(true);
    if (rememberMe) {
      expect(sessionCookie?.expires).toBeGreaterThan(Date.now() / 1000);
    } else {
      expect(sessionCookie?.expires).toBe(-1);
      await page.getByRole("button", { name: "Account" }).click();
      await page.getByRole("button", { name: "Sign out" }).click();
      await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    }
  }
});

test("keeps a signed-in user out of another organization's page and API", async ({ page, browser, baseURL }) => {
  const id = randomUUID().slice(0, 12);
  const slug = `private-${id}`;
  await signInSeededUser(page, `private-${id}@example.com`);
  await createOrganization(page, "Private School", slug);

  const other = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 } });
  try {
    const stranger = await other.newPage();
    await stranger.goto(`/org/${slug}`);
    await expect(stranger.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await signInSeededUser(stranger, `outsider-${id}@example.com`);
    expect((await stranger.request.get(`/api/organizations/${slug}/overview`)).status()).toBe(404);
    expect((await stranger.request.get(`/api/schools/${slug}/overview`)).status()).toBe(404);
    expect((await stranger.goto(`/s/${slug}`))?.status()).toBe(403);
    await expect(stranger.getByRole("heading", { name: "Access denied" })).toBeVisible();
    await expect(stranger.getByRole("navigation", { name: "Workspace navigation" })).toHaveCount(0);
    await stranger.goto(`/org/${slug}`);
    await expect(stranger.getByRole("heading", { name: "Organization unavailable" })).toBeVisible();
    await expect(stranger.getByText("Private School", { exact: true })).toHaveCount(0);
  } finally {
    await other.close();
  }
});

test("resolves two local school hosts and the shared school link without mixing portal sessions", async ({ page, browser, baseURL }) => {
  const id = randomUUID().slice(0, 12);
  const north = `north-${id}`;
  const south = `south-${id}`;
  const owner = `portal-${id}@example.test`;
  const host = (slug: string) => new URL(baseURL!).origin.replace("localhost", `${slug}.localhost`);
  await signInSeededUser(page, owner);
  await createOrganization(page, "North School", north);
  await page.getByRole("link", { name: "All schools" }).click();
  await createOrganization(page, "South School", south);

  const portal = await browser.newContext({ viewport: { width: 320, height: 760 } });
  try {
    const school = await portal.newPage();
    await portal.addCookies([{ name: "schoolsoft-locale", value: "pt-PT", url: host(north) }]);
    await school.goto(host(north));
    await expect(school.getByRole("heading", { name: "Iniciar sessão" })).toBeVisible();
    await expect(school.getByText("North School", { exact: true })).toBeVisible();
    expect(await school.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    const audit = await new AxeBuilder({ page: school }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(audit.violations.map(({ id }) => id)).toEqual([]);
    await signIn(school, owner, true);
    await expect(school.getByRole("heading", { name: "North School" })).toBeVisible();
    await expect(school).toHaveURL(`${host(north)}/`);
    await expect(school.getByText("Proprietário", { exact: true })).toBeVisible();
    await school.reload();
    await expect(school.getByRole("heading", { name: "North School" })).toBeVisible();
    const mobileNav = school.getByRole("navigation", { name: "Navegação do portal" });
    await expect(mobileNav.getByRole("link", { name: "Visão geral" })).toHaveAttribute("aria-current", "page");
    await expect(mobileNav.getByRole("link", { name: "Todas as escolas" })).toHaveAttribute("href", new URL(baseURL!).origin);
    expect(await school.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    const dashboardAudit = await new AxeBuilder({ page: school }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(dashboardAudit.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) }))).toEqual([]);
    const refresh = school.waitForResponse(`**/api/schools/${north}/overview`);
    await school.getByRole("button", { name: "Atualizar visão geral" }).click();
    expect((await refresh).ok()).toBe(true);
    await school.getByRole("button", { name: "Enviar e-mail de teste" }).click();
    await expect(school.getByRole("status")).toContainText("Pré-visualização concluída.");
    expect((await school.request.get(`${host(north)}/api/schools/${south}/overview`)).status()).toBe(404);
    expect((await school.goto(`${host(north)}/s/${south}`))?.status()).toBe(404);

    await school.goto(host(south));
    await expect(school.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await expect(school.getByText("South School", { exact: true })).toBeVisible();
    expect((await school.goto(host(`unknown-${id}`)))?.status()).toBe(404);
    await expect(school.getByRole("heading", { name: "School unavailable" })).toBeVisible();
    await school.getByRole("link", { name: "Return to SchoolSoft" }).click();
    await expect(school.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await school.goto(`${baseURL}/s/${south}`);
    await expect(school.getByText("South School", { exact: true })).toBeVisible();
    await school.getByRole("link", { name: "Forgot password?" }).click();
    await school.getByRole("link", { name: "Back to sign in" }).click();
    await expect(school).toHaveURL(`${baseURL}/s/${south}`);
    await school.setViewportSize({ width: 1366, height: 860 });
    await signIn(school, owner);
    await expect(school.getByRole("heading", { name: "South School" })).toBeVisible();
  } finally {
    await portal.close();
  }
});

test("supports keyboard navigation and long school names in both dashboard languages", async ({ page }) => {
  const id = randomUUID().slice(0, 12);
  const name = "Agrupamento de Escolas do Vale do Tejo e Região Metropolitana de Lisboa";
  await page.setViewportSize({ width: 1440, height: 960 });
  await signInSeededUser(page, `dashboard-${id}@example.test`);
  await createOrganization(page, name, `dashboard-${id}`);
  await page.goto(`/s/dashboard-${id}`);
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Workspace navigation" })
    .getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
  const auditDesktop = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(auditDesktop.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) }))).toEqual([]);

  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await skip.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();

  const account = page.getByRole("button", { name: "Account" });
  await account.press("Enter");
  await expect(page.getByRole("dialog", { name: "Account" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(account).toBeFocused();

  await page.getByRole("button", { name: /Language/ }).click();
  await page.getByRole("option", { name: "Português (Portugal)" }).click();
  await expect(page.getByRole("listbox")).toBeHidden();
  await expect(page.getByRole("button", { name: "Conta" })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 800 });
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole("link", { name: "Todas as escolas" }).click();
  await expect(page.getByRole("heading", { name: "Escolas", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Todas as escolas" })).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: new RegExp(name) }).click();
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
});
