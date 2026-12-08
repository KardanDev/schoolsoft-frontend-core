import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function checkAccessibility(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations.map(({ id, nodes }) => ({
    id,
    elements: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
  }))).toEqual([]);
}

test("shows the default and branded components with accessible interactions", async ({ page }) => {
  await page.goto("/design-system");
  await expect(page.getByRole("heading", { name: "Component library" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Staff directory" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Empty state" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Loading state" })).toBeVisible();
  await checkAccessibility(page);

  await page.getByRole("tab", { name: "Default theme" }).press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Northview School" })).toHaveAttribute("aria-selected", "true");
  const mark = page.getByRole("tabpanel").locator(".school-mark");
  await expect.poll(() => mark.evaluate((node) => getComputedStyle(node, "::after").backgroundImage))
    .toContain("/school-logos/northview.png");

  const save = page.getByRole("button", { name: "Save sample" });
  await expect(save).toHaveCSS("background-color", "rgb(23, 77, 67)");
  await expect(save).toHaveCSS("color", "rgb(255, 255, 255)");
  await save.press("Enter");
  await expect(page.getByRole("alert").filter({ hasText: "Enter at least two characters." })).toBeVisible();
  await checkAccessibility(page);

  await page.getByRole("textbox", { name: "Display name" }).fill("Taylor");
  await save.press("Enter");
  await expect(page.getByText("Sample saved", { exact: true })).toBeVisible();

  const trigger = page.getByRole("button", { name: "Open dialog" });
  await trigger.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Review sample" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(dialog.locator(":focus")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("fits the school preview on a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/design-system");
  await page.getByRole("tab", { name: "Northview School" }).click();
  await expect(page.getByRole("heading", { name: "Northview School" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await checkAccessibility(page);
});
