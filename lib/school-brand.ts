import type { CSSProperties } from "react";

export type SchoolBrand = {
  accent?: string;
  logoPath?: string;
};

type BrandStyle = CSSProperties & Partial<Record<
  "--accent" | "--accent-foreground" | "--accent-hover" | "--school-logo" | "--school-logo-fallback",
  string
>>;

const hexColor = /^#[0-9a-f]{6}$/i;
const schoolLogo = /^\/school-logos\/[a-z0-9][a-z0-9-]*\.(avif|jpe?g|png|webp)$/;

function luminance(hex: string) {
  const channels = [1, 3, 5].map((offset) => {
    const channel = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const [red, green, blue] = channels;
  return red * 0.2126 + green * 0.7152 + blue * 0.0722;
}

export function schoolBrandStyle({ accent, logoPath }: SchoolBrand = {}): BrandStyle {
  const style: BrandStyle = {};
  if (accent && hexColor.test(accent)) {
    const light = luminance(accent);
    const whiteContrast = 1.05 / (light + 0.05);
    const blackContrast = (light + 0.05) / 0.05;
    const useWhite = whiteContrast >= blackContrast;
    style["--accent"] = accent;
    style["--accent-foreground"] = useWhite ? "#ffffff" : "#000000";
    // Move away from the foreground on hover so text contrast can only increase.
    style["--accent-hover"] = `color-mix(in srgb, ${accent} 90%, ${useWhite ? "#000000" : "#ffffff"})`;
  }
  if (logoPath && schoolLogo.test(logoPath)) {
    style["--school-logo"] = `url("${logoPath}")`;
    style["--school-logo-fallback"] = "hidden";
  }
  return style;
}
