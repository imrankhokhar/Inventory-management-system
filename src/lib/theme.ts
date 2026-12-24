import {
  DEFAULT_SCHEME_ID,
  SCHEME_IDS,
  SCHEME_STORAGE_KEY,
  applyScheme,
  getStoredScheme,
} from "@/lib/color-schemes";

export const THEME_STORAGE_KEY = "stockdesk-theme";

export const THEME_OPTIONS = ["system", "light", "dark"] as const;

export type ThemePreference = (typeof THEME_OPTIONS)[number];
export type ResolvedTheme = "light" | "dark";

export function isThemePreference(value: string | null): value is ThemePreference {
  return THEME_OPTIONS.includes(value as ThemePreference);
}

export function getStoredTheme(): ThemePreference {
  if (typeof window === "undefined") return "system";
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

export function resolveTheme(preference: ThemePreference): ResolvedTheme {
  if (preference === "light" || preference === "dark") return preference;
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function applyTheme(preference: ThemePreference) {
  if (typeof document === "undefined") return;
  const resolved = resolveTheme(preference);
  const root = document.documentElement;
  root.classList.toggle("dark", resolved === "dark");
  root.dataset.theme = preference;
  root.style.colorScheme = resolved;
}

export function applyAppearance(
  preference: ThemePreference = getStoredTheme(),
  scheme: string = getStoredScheme()
) {
  applyTheme(preference);
  applyScheme(scheme);
}

const schemeList = SCHEME_IDS.map((id) => `"${id}"`).join(",");

export const THEME_INIT_SCRIPT = `(function(){try{var k="stockdesk-theme";var p=localStorage.getItem(k)||"system";if(p!=="light"&&p!=="dark"&&p!=="system")p="system";var d=p==="dark"||(p==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.dataset.theme=p;r.style.colorScheme=d?"dark":"light";var sk="${SCHEME_STORAGE_KEY}";var s=localStorage.getItem(sk)||"${DEFAULT_SCHEME_ID}";var allowed=[${schemeList}];if(allowed.indexOf(s)<0)s="${DEFAULT_SCHEME_ID}";r.dataset.scheme=s;}catch(e){}})();`;
