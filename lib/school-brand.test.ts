import { describe, expect, it } from "vitest";
import { schoolBrandStyle } from "./school-brand";

describe("school branding", () => {
  it("inherits the default HeroUI theme when branding is absent or invalid", () => {
    expect(schoolBrandStyle()).toEqual({});
    expect(schoolBrandStyle({ accent: "red; color: transparent" })).toEqual({});
  });

  it.each([
    ["#174d43", "#ffffff", "#000000"],
    ["#ffffff", "#000000", "#ffffff"],
    ["#757575", "#ffffff", "#000000"],
    ["#767676", "#000000", "#ffffff"],
  ])("provides a high-contrast foreground and hover for %s", (accent, foreground, hoverTarget) => {
    expect(schoolBrandStyle({ accent })).toMatchObject({
      "--accent": accent,
      "--accent-foreground": foreground,
      "--accent-hover": `color-mix(in srgb, ${accent} 90%, ${hoverTarget})`,
    });
  });

  it("accepts school logo paths from the local asset directory", () => {
    expect(schoolBrandStyle({ logoPath: "/school-logos/northview.png" })).toEqual({
      "--school-logo": 'url("/school-logos/northview.png")',
      "--school-logo-fallback": "hidden",
    });
  });

  it.each([
    "https://example.com/logo.png",
    "//example.com/logo.png",
    "/school-logos/../logo.png",
    "/school-logos/logo.svg",
    '/school-logos/logo.png")',
  ])("ignores unsupported logo path %s", (logoPath) => {
    expect(schoolBrandStyle({ logoPath })).toEqual({});
  });
});
