import { expect, test } from "@playwright/test";

test("switches sign-in and registration to European Portuguese and remembers the choice", async ({ page }) => {
  await page.goto("/?error=expired");
  const login = page.getByRole("main");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await page.getByRole("combobox", { name: "Language" }).selectOption("pt-PT");

  await expect(login).toHaveAttribute("lang", "pt-PT");
  await expect(page.getByRole("heading", { name: "Iniciar sessão" })).toBeVisible();
  await expect(page.getByText("Aceda às suas organizações no SchoolSoft.")).toBeVisible();
  await expect(page.getByLabel("Endereço de e-mail")).toBeVisible();
  await expect(page.getByLabel("Palavra-passe")).toBeVisible();
  await expect(login.getByRole("alert")).toContainText("Não foi possível utilizar a ligação de confirmação.");

  await page.getByRole("button", { name: "Criar uma conta" }).click();
  await expect(page.getByRole("heading", { name: "Crie a sua conta" })).toBeVisible();
  await expect(page.getByLabel("Nome completo")).toBeVisible();
  await expect(page.getByRole("button", { name: "Criar conta", exact: true })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("combobox", { name: "Idioma" })).toHaveValue("pt-PT");
  await page.getByRole("button", { name: "Iniciar sessão", exact: true }).click();
  await expect(page.getByText("Introduza um endereço de e-mail válido.")).toBeVisible();
  await expect(page.getByText("Utilize entre 12 e 128 caracteres.")).toBeVisible();
  await page.getByLabel("Endereço de e-mail").fill("missing-locale-account@example.com");
  await page.getByLabel("Palavra-passe").fill("locale-browser-test-password");
  await page.getByRole("button", { name: "Iniciar sessão", exact: true }).click();
  await expect(login.getByRole("alert")).toContainText("Não foi possível iniciar sessão.");

  await page.getByRole("combobox", { name: "Idioma" }).selectOption("en");
  await expect(login).toHaveAttribute("lang", "en");
  await expect(login.getByRole("alert")).toContainText("Could not sign in.");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});
