"use client";

import { InputHTMLAttributes, useEffect, useRef, useState } from "react";
import { Check, Circle, Eye, EyeOff } from "lucide-react";
import { PASSWORD_RULES, newPasswordError } from "@/lib/validation";

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  /** For choosing a new password: enforces the password rules and lists them. */
  isNew?: boolean;
  /** For confirming a password: the name of the field it must match. */
  matches?: string;
};

export function PasswordInput({
  className = "",
  isNew = false,
  matches,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const [typed, setTyped] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const input = inputRef.current;
    const form = input?.form;
    if (!input || !form || (!isNew && !matches)) return;

    // Listens on the form, because editing either password changes the match.
    const onInput = () => {
      let error = "";
      if (input.value && isNew) error = newPasswordError(input.value) ?? "";
      if (input.value && matches) {
        const other = form.elements.namedItem(matches) as HTMLInputElement | null;
        if (input.value !== other?.value) error = "Passwords do not match.";
      }
      input.setCustomValidity(error);
      setTyped(input.value);
    };
    // React clears the form after a submit.
    const onReset = () => {
      input.setCustomValidity("");
      setTyped("");
    };

    form.addEventListener("input", onInput);
    form.addEventListener("reset", onReset);
    return () => {
      form.removeEventListener("input", onInput);
      form.removeEventListener("reset", onReset);
    };
  }, [isNew, matches]);

  return (
    <div>
      <div className="relative">
        <input
          autoComplete={isNew || matches ? "new-password" : "current-password"}
          {...props}
          ref={inputRef}
          type={visible ? "text" : "password"}
          // Edge adds its own "show password" icon; hide it.
          className={`${className} pr-11 [&::-ms-reveal]:hidden`}
        />
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 transition hover:text-slate-700 dark:hover:text-slate-200"
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {isNew && (
        <ul className="mt-2 grid gap-1 text-xs sm:grid-cols-2">
          {PASSWORD_RULES.map((rule) => {
            const met = rule.test(typed);
            const Icon = met ? Check : Circle;
            return (
              <li
                key={rule.label}
                data-met={met}
                className={`flex items-center gap-1.5 ${
                  met
                    ? "text-teal-700 dark:text-teal-300"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                <Icon className="h-3 w-3 shrink-0" aria-hidden />
                {rule.label}
                {met && <span className="sr-only"> (done)</span>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
