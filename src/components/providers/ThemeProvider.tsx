"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";
import {
  DEFAULT_SCHEME_ID,
  SCHEME_STORAGE_KEY,
  applyScheme,
  getStoredScheme,
} from "@/lib/color-schemes";
import {
  THEME_STORAGE_KEY,
  applyTheme,
  getStoredTheme,
  resolveTheme,
  type ResolvedTheme,
  type ThemePreference,
} from "@/lib/theme";

type ThemeContextValue = {
  preference: ThemePreference;
  resolved: ResolvedTheme;
  scheme: string;
  setPreference: (preference: ThemePreference) => void;
  setScheme: (scheme: string) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>("system");
  const [resolved, setResolved] = useState<ResolvedTheme>("light");
  const [scheme, setSchemeState] = useState(DEFAULT_SCHEME_ID);

  useLayoutEffect(() => {
    const storedTheme = getStoredTheme();
    const storedScheme = getStoredScheme();
    setPreferenceState(storedTheme);
    setResolved(resolveTheme(storedTheme));
    setSchemeState(storedScheme);
    applyTheme(storedTheme);
    applyScheme(storedScheme);
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onMediaChange = () => {
      const current = getStoredTheme();
      if (current === "system") {
        applyTheme("system");
        setResolved(resolveTheme("system"));
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY) {
        const next = getStoredTheme();
        setPreferenceState(next);
        setResolved(resolveTheme(next));
        applyTheme(next);
      }
      if (event.key === SCHEME_STORAGE_KEY) {
        const next = getStoredScheme();
        setSchemeState(next);
        applyScheme(next);
      }
    };

    media.addEventListener("change", onMediaChange);
    window.addEventListener("storage", onStorage);
    return () => {
      media.removeEventListener("change", onMediaChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const setPreference = useCallback((next: ThemePreference) => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage failures and still apply the theme for this session.
    }
    setPreferenceState(next);
    setResolved(resolveTheme(next));
    applyTheme(next);
  }, []);

  const setScheme = useCallback((next: string) => {
    try {
      window.localStorage.setItem(SCHEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage failures and still apply the scheme for this session.
    }
    setSchemeState(next);
    applyScheme(next);
  }, []);

  const value = useMemo(
    () => ({ preference, resolved, scheme, setPreference, setScheme }),
    [preference, resolved, scheme, setPreference, setScheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return context;
}
