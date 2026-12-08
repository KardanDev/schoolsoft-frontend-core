import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const cases = [
  {
    locale: "en", language: /Language$/, id: "Sign-in ID", password: "Password", show: "Show password", hide: "Hide password",
    remember: "Remember me", signIn: "Sign in", pending: "Signing in…", invalid: "Could not sign in.",
    emailOnly: "Enter the email address linked to your account.", forgot: "Forgot password?",
    help: "Password help", back: "Back to sign in", register: "Create an account", registration: "Create your account",
  },
  {
    locale: "pt-PT", language: /Idioma$/, id: "Identificador de acesso", password: "Palavra-passe", show: "Mostrar palavra-passe",
    hide: "Ocultar palavra-passe", remember: "Manter sessão iniciada", signIn: "Iniciar sessão",
    pending: "A iniciar sessão…", invalid: "Não foi possível iniciar sessão.",
    emailOnly: "Introduza o endereço de e-mail associado à sua conta.", forgot: "Esqueceu-se da palavra-passe?",
    help: "Ajuda com a palavra-passe", back: "Voltar ao início de sessão", register: "Criar uma conta", registration: "Crie a sua conta",
  },
];

for (const copy of cases) {
  test(`fits every auth screen at phone, tablet and desktop widths in ${copy.locale}`, async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "schoolsoft-locale", url: baseURL!, value: copy.locale }]);

    async function expectNoHorizontalScroll(width: number) {
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }

    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      const signIn = page.getByRole("button", { name: copy.signIn, exact: true });
      const showPassword = page.getByRole("button", { name: copy.show });
      const forgot = page.getByRole("link", { name: copy.forgot });
      const language = page.getByRole("button", { name: copy.language });
      await expect(signIn).toBeVisible();
      await expectNoHorizontalScroll(width);
      for (const control of [language, signIn, showPassword, forgot]) {
        await expect(control).toBeVisible();
        const box = (await control.boundingBox())!;
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
      }

      await language.click();
      await expect(page.getByRole("listbox")).toBeVisible();
      await expectNoHorizontalScroll(width);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("listbox")).toBeHidden();

      await page.getByRole("button", { name: copy.register, exact: true }).click();
      await expect(page.getByRole("heading", { name: copy.registration })).toBeVisible();
      await expectNoHorizontalScroll(width);

      await page.getByRole("button", { name: copy.back, exact: true }).click();
      await forgot.click();
      await expect(page.getByRole("heading", { name: copy.help })).toBeVisible();
      await expectNoHorizontalScroll(width);
    }
  });

  test(`supports keyboard sign-in and password help at 360px in ${copy.locale}`, async ({ page, context, baseURL }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await context.addCookies([{ name: "schoolsoft-locale", url: baseURL!, value: copy.locale }]);
    await page.goto("/");
    const signIn = page.getByRole("button", { name: copy.signIn, exact: true });
    const identifier = page.getByRole("textbox", { name: copy.id });
    const password = page.getByLabel(copy.password, { exact: true });
    const remember = page.getByRole("checkbox", { name: copy.remember });
    const alert = page.getByRole("main").getByRole("alert");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    const audit = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(audit.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) }))).toEqual([]);

    await signIn.press("Enter");
    await expect(identifier).toBeFocused();
    await expect(identifier).toHaveAttribute("aria-invalid", "true");
    await page.keyboard.type("000123");
    await page.keyboard.press("Tab");
    await expect(password).toBeFocused();
    await page.keyboard.type("browser-sign-in-password");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: copy.show })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(password).toHaveAttribute("type", "text");
    await expect(page.getByRole("button", { name: copy.hide })).toBeFocused();
    await page.keyboard.press("Space");
    await expect(password).toHaveAttribute("type", "password");
    await page.keyboard.press("Tab");
    await expect(remember).toBeFocused();
    await expect(remember).not.toBeChecked();
    await page.keyboard.press("Space");
    await expect(remember).toBeChecked();
    await page.keyboard.press("Tab");
    const forgot = page.getByRole("link", { name: copy.forgot });
    await expect(forgot).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(signIn).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(alert).toHaveText(copy.emailOnly);

    await identifier.fill("wrong-account@example.com");
    const pending = Promise.withResolvers<void>();
    await page.route("**/api/auth/sign-in/email", async (route) => {
      await pending.promise;
      await route.fulfill({ status: 401, json: { message: "Internal authentication detail" } });
    });
    try {
      await signIn.press("Enter");
      const loading = page.getByRole("button", { name: copy.pending, exact: true });
      await expect(loading).toBeVisible();
      await expect(loading).toBeDisabled();
    } finally {
      pending.resolve();
    }
    await expect(alert).toContainText(copy.invalid);
    await expect(page.getByText("Internal authentication detail")).toHaveCount(0);
    await forgot.press("Enter");
    await expect(page).toHaveURL("/forgot-password");
    await expect(page.getByRole("heading", { name: copy.help })).toBeVisible();
    await page.getByRole("link", { name: copy.back }).press("Enter");
    await expect(page.getByRole("heading", { name: copy.signIn })).toBeVisible();
  });
}
