import { describe, expect, it } from "vitest";
import { formatDate, formatNumber, formatSchoolRole, messages, resolveLocale } from "./index";

describe("launch locales", () => {
  it("accepts the approved locales and falls back to English", () => {
    expect(resolveLocale("pt-PT")).toBe("pt-PT");
    expect(resolveLocale("en")).toBe("en");
    expect(resolveLocale("pt-BR")).toBe("en");
    expect(resolveLocale(undefined)).toBe("en");
  });

  it("provides the same sign-in messages for both languages", () => {
    expect(Object.keys(messages["pt-PT"].auth)).toEqual(Object.keys(messages.en.auth));
    expect(messages["pt-PT"].auth.password).toBe("Palavra-passe");
  });

  it("formats dates and numbers for European Portuguese", () => {
    const day = new Date("2026-12-08T00:00:00Z");
    expect(formatDate(day, "en")).toBe("December 8, 2026");
    expect(formatDate(day, "pt-PT")).toBe("8 de dezembro de 2026");
    expect(formatNumber(2.5, "en")).toBe("2.5");
    expect(formatNumber(2.5, "pt-PT")).toBe("2,5");
  });

  it("localizes known school roles and preserves roles introduced by the API", () => {
    expect(formatSchoolRole("principal", "en")).toBe("Principal");
    expect(formatSchoolRole("principal", "pt-PT")).toBe("Diretor");
    expect(formatSchoolRole("teacher", "pt-PT")).toBe("teacher");
  });
});
