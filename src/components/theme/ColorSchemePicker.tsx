"use client";

import { useEffect, useState } from "react";
import {
  COLOR_SCHEMES,
  DEFAULT_SCHEME_ID,
  SCHEME_STORAGE_KEY,
  applyScheme,
  getStoredScheme,
} from "@/lib/color-schemes";
import { useTheme } from "@/components/providers/ThemeProvider";

export function ColorSchemePicker() {
  const theme = useTheme();
  const [scheme, setSchemeState] = useState(
    theme.scheme || DEFAULT_SCHEME_ID
  );

  useEffect(() => {
    setSchemeState(theme.scheme || getStoredScheme());
  }, [theme.scheme]);

  function selectScheme(id: string) {
    setSchemeState(id);

    if (typeof theme.setScheme === "function") {
      theme.setScheme(id);
      return;
    }

    try {
      window.localStorage.setItem(SCHEME_STORAGE_KEY, id);
    } catch {
      // Ignore storage failures and still apply the scheme for this session.
    }
    applyScheme(id);
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          Color schemes
        </h3>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Pick one of 20 palettes. The whole app updates immediately.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {COLOR_SCHEMES.map((option) => {
          const selected = scheme === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => selectScheme(option.id)}
              className={`rounded-3xl border p-4 text-left transition ${
                selected
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] ring-2 ring-[var(--accent)]/20"
                  : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-600 dark:hover:bg-slate-800"
              }`}
            >
              <span className="flex items-center gap-2">
                {option.swatches.map((color) => (
                  <span
                    key={color}
                    className="h-7 w-7 rounded-full ring-1 ring-black/10"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </span>
              <p className="mt-3 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                {option.name}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {option.description}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
