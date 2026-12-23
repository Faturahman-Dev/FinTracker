import { describe, expect, it } from "vitest";
import {
  DEFAULT_THEME,
  isValidTheme,
  normalizeTheme,
  readThemeCookie,
  resolveTheme,
  THEME_COOKIE_NAME,
} from "@/lib/theme";

describe("theme utilities", () => {
  it("validates supported theme preferences", () => {
    expect(isValidTheme("light")).toBe(true);
    expect(isValidTheme("dark")).toBe(true);
    expect(isValidTheme("system")).toBe(true);
    expect(isValidTheme("sepia")).toBe(false);
    expect(isValidTheme(null)).toBe(false);
  });

  it("normalizes invalid preferences back to default", () => {
    expect(normalizeTheme("dark")).toBe("dark");
    expect(normalizeTheme("system")).toBe("system");
    expect(normalizeTheme("unknown")).toBe(DEFAULT_THEME);
    expect(normalizeTheme(undefined)).toBe(DEFAULT_THEME);
  });

  it("resolves explicit and system preferences accurately", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });

  it("reads valid theme preference from cookie string", () => {
    expect(readThemeCookie(`${THEME_COOKIE_NAME}=dark; foo=bar`)).toBe("dark");
    expect(readThemeCookie(`foo=bar; ${THEME_COOKIE_NAME}=system`)).toBe("system");
    expect(readThemeCookie(`${THEME_COOKIE_NAME}=invalid`)).toBeNull();
    expect(readThemeCookie("foo=bar")).toBeNull();
  });
});
