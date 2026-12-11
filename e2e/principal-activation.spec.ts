import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const token = "A".repeat(43);
const password = "browser-only-activation-password";

test("activates an invitation without leaving the token in the URL or signing the user in", async ({ page, context, baseURL }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  let submissions = 0;
  await page.route("**/api/activation/principal", async (route) => {
    submissions++;
    expect(route.request().method()).toBe("POST");
    expect(route.request().postDataJSON()).toEqual({ token, name: "Invited Principal", password });
    await route.fulfill({ json: { schoolUrl: `${baseURL}/s/registered-school` } });
  });
  await page.goto(`/activate#token=${token}`);
  await expect(page).toHaveURL("/activate");
  await expect(page.getByRole("heading", { name: "Activate your principal account" })).toBeVisible();
  const audit = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(audit.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) }))).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByLabel("Full name").fill("Invited Principal");
  await page.getByLabel("New password", { exact: true }).fill(password);
  await page.getByLabel("Confirm new password", { exact: true }).fill("a-different-password");
  await page.getByRole("button", { name: "Activate account", exact: true }).click();
  await expect(page.getByText("The passwords don’t match.")).toBeVisible();
  expect(submissions).toBe(0);
  await page.getByLabel("Confirm new password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Activate account", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your account is active" })).toBeFocused();
  await expect(page.getByRole("link", { name: "Continue to school sign-in" })).toHaveAttribute("href", "/s/registered-school");
  expect((await context.cookies()).some(({ name }) => name.endsWith(".session_token"))).toBe(false);
  expect(submissions).toBe(1);
});

test("shows the localized unavailable-invitation state without a usable fragment", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "schoolsoft-locale", url: baseURL!, value: "pt-PT" }]);
  await page.goto("/activate");
  await expect(page.getByRole("heading", { name: /ligação de ativação/i })).toBeFocused();
  await expect(page.locator("form")).toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-PT");
});
