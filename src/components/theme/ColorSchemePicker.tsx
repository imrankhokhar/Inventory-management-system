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
        <h3 className="font-display text-base font-semibold text-slate-900">
          Color scheme for everyone
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          Only Admins can see this. The palette you pick is used on every
          user&apos;s screen; others see it the next time they load a page.
        </p>
      </div>
      {error && (
        <p role="alert" className="alert alert-error">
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
                : "border-slate-200 bg-white hover:bg-slate-50"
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
            <p className="mt-3 font-display text-sm font-semibold text-slate-900">
              {option.name}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {option.description}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
