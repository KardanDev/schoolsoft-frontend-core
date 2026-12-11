import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";

const password = "browser-test-password-123!";

async function signInSeededUser(page: Page, email: string) {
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
  await page.goto("/");
  await page.getByLabel("Sign-in ID").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Organizations", exact: true })).toBeVisible();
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
  await expect(page.getByText("owner", { exact: true })).toBeVisible();
  const refresh = page.waitForResponse(`**/api/organizations/north-${id}/overview`);
  await page.getByRole("button", { name: "Refresh overview" }).click();
  expect((await refresh).ok()).toBe(true);

  await page.getByRole("button", { name: "Send test email" }).click();
  await expect(page.getByRole("status")).toContainText("Preview completed");
  await page.getByRole("button", { name: "Send test email" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Wait a minute");

  await page.getByRole("link", { name: "All organizations" }).click();
  await createOrganization(page, "South School", `south-${id}`);
  await page.getByRole("link", { name: "All organizations" }).click();
  await page.getByRole("link", { name: /North School/ }).click();
  await expect(page.getByRole("heading", { name: "North School" })).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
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
    await stranger.goto(`/org/${slug}`);
    await expect(stranger.getByRole("heading", { name: "Organization unavailable" })).toBeVisible();
    await expect(stranger.getByText("Private School", { exact: true })).toHaveCount(0);
  } finally {
    await other.close();
  }
});
