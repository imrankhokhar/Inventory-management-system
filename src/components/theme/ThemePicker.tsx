"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/providers/ThemeProvider";
import type { ThemePreference } from "@/lib/theme";

const options: {
  value: ThemePreference;
  label: string;
  description: string;
  icon: typeof Sun;
}[] = [
  {
    value: "system",
    label: "System",
    description: "Match the appearance of this device.",
    icon: Monitor,
  },
  {
    value: "light",
    label: "Light",
    description: "Always use the light theme.",
    icon: Sun,
  },
  {
    value: "dark",
    label: "Dark",
    description: "Always use the dark theme.",
    icon: Moon,
  },
];

export function ThemePicker() {
  const { preference, resolved, setPreference } = useTheme();

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        {options.map((option) => {
          const Icon = option.icon;
          const selected = preference === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => setPreference(option.value)}
              className={`rounded-3xl border p-5 text-left transition ${
                selected
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] ring-2 ring-[var(--accent)]/20"
                  : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-600 dark:hover:bg-slate-800"
              }`}
            >
              <span
                className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                  selected
                    ? "bg-[var(--accent)] text-white"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                <Icon className="h-5 w-5" />
              </span>
              <p className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                {option.label}
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {option.description}
              </p>
            </button>
          );
        })}
      </div>
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Current appearance:{" "}
        <span className="font-medium text-slate-800 dark:text-slate-200">
          {resolved === "dark" ? "Dark" : "Light"}
        </span>
        {preference === "system" ? " (following system)" : ""}
      </p>
    </div>
  );
}
