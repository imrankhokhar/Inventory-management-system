"use client";

import { InputHTMLAttributes, useEffect, useRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { PasswordRules } from "@/components/forms/PasswordRules";
import { newPasswordError } from "@/lib/validation";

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
          className="absolute inset-y-0 right-0 flex items-center px-3.5 text-[var(--muted)] transition hover:text-[var(--ink)]"
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {isNew && <PasswordRules password={typed} />}
    </div>
  );
}
