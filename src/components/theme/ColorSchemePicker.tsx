"use client";

import { useOptimistic, useState, useTransition } from "react";
import { saveColorScheme } from "@/app/actions/settings";
import { COLOR_SCHEMES, applyScheme } from "@/lib/color-schemes";

/** Sets the color scheme of the whole app, for everyone. Admin only. */
export function ColorSchemePicker({ current }: { current: string }) {
  const [selected, setSelected] = useOptimistic(current);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function selectScheme(id: string) {
    setError("");
    startTransition(async () => {
      setSelected(id);
      applyScheme(id); // Show it right away while it saves.
      const result = await saveColorScheme(id).catch(() => ({
        error: "Could not save the color scheme. Please try again.",
      }));
      if (result.error) {
        applyScheme(current);
        setError(result.error);
      }
    });
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          Color scheme for everyone
        </h3>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Only Admins can see this. The palette you pick is used on every
          user&apos;s screen; others see it the next time they load a page.
        </p>
      </div>
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {COLOR_SCHEMES.map((option) => (
          <button
            key={option.id}
            type="button"
            disabled={pending}
            aria-pressed={selected === option.id}
            onClick={() => selectScheme(option.id)}
            className={`rounded-3xl border p-4 text-left transition ${
              selected === option.id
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
        ))}
      </div>
    </div>
  );
}
