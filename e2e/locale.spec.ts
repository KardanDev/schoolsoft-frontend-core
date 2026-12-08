import { expect, test } from "@playwright/test";

test("switches sign-in and registration to European Portuguese and remembers the choice", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/?error=expired");
  const login = page.getByRole("main");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await page.getByRole("button", { name: /Language$/ }).click();
  await page.getByRole("option", { name: "Português (Portugal)" }).click();

  await expect(login).toHaveAttribute("lang", "pt-PT");
  await expect(page.getByRole("heading", { name: "Iniciar sessão" })).toBeVisible();
  await expect(page.getByText("Aceda às suas organizações no SchoolSoft.")).toBeVisible();
  await expect(page.getByLabel("Identificador de acesso")).toBeVisible();
  await expect(page.getByLabel("Palavra-passe", { exact: true })).toBeVisible();
  await expect(login.getByRole("alert")).toContainText("Não foi possível utilizar a ligação de confirmação.");

  await page.getByRole("button", { name: "Criar uma conta" }).click();
  await expect(page.getByRole("heading", { name: "Crie a sua conta" })).toBeVisible();
  await expect(page.getByLabel("Nome completo")).toBeVisible();
  await expect(page.getByRole("button", { name: "Criar conta", exact: true })).toBeVisible();

  await page.reload();
  const language = page.getByRole("button", { name: /Idioma$/ });
  await expect(language).toContainText("Português (Portugal)");
  await page.getByRole("button", { name: "Iniciar sessão", exact: true }).click();
  await expect(page.getByText("Introduza o seu identificador de acesso.")).toBeVisible();
  await expect(page.getByText("Utilize entre 12 e 128 caracteres.")).toBeVisible();
  await page.getByLabel("Identificador de acesso").fill("missing-locale-account@example.com");
  await page.getByLabel("Palavra-passe", { exact: true }).fill("locale-browser-test-password");
  await page.getByRole("button", { name: "Iniciar sessão", exact: true }).click();
  await expect(login.getByRole("alert")).toContainText("Não foi possível iniciar sessão.");

  await language.press("Enter");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Home");
  await page.keyboard.press("Enter");
  await expect(login).toHaveAttribute("lang", "en");
  await expect(login.getByRole("alert")).toContainText("Could not sign in.");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});
