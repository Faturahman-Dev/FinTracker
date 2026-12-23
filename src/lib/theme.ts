export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "fintracker_theme";
export const THEME_COOKIE_NAME = "fintracker_theme";
export const DEFAULT_THEME: ThemePreference = "light";

export const THEME_META_COLORS: Record<ResolvedTheme, string> = {
  light: "#115E3F",
  dark: "#121413",
};

export function isValidTheme(value: unknown): value is ThemePreference {
  return value === "light" || value === "dark" || value === "system";
}

export function normalizeTheme(value: unknown): ThemePreference {
  return isValidTheme(value) ? value : DEFAULT_THEME;
}

export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean
): ResolvedTheme {
  if (preference === "system") {
    return systemPrefersDark ? "dark" : "light";
  }
  return preference;
}

export function readThemeCookie(cookieHeader: string): ThemePreference | null {
  const match = cookieHeader.match(
    new RegExp(`(?:^|;\\s*)${THEME_COOKIE_NAME}=([^;]+)`)
  );
  if (!match) return null;
  const decoded = decodeURIComponent(match[1]);
  return isValidTheme(decoded) ? decoded : null;
}

export const THEME_INIT_SCRIPT = `(function(){try{var k="${THEME_STORAGE_KEY}";var v=localStorage.getItem(k);if(v!=="light"&&v!=="dark"&&v!=="system"){var m=document.cookie.match(/(?:^|;\\s*)${THEME_COOKIE_NAME}=([^;]+)/);if(m){var c=decodeURIComponent(m[1]);if(c==="light"||c==="dark"||c==="system")v=c;}}if(v!=="light"&&v!=="dark"&&v!=="system")v="${DEFAULT_THEME}";var dark=v==="dark"||(v==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=dark?"dark":"light";var el=document.documentElement;el.classList.toggle("dark",dark);el.dataset.theme=r;el.style.colorScheme=r;var meta=document.querySelector('meta[name="theme-color"]');if(meta){meta.setAttribute("content",dark?"${THEME_META_COLORS.dark}":"${THEME_META_COLORS.light}");}}catch(e){}})();`;
