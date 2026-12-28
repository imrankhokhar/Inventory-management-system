"use client";

import type { InputHTMLAttributes } from "react";
import { emailError } from "@/lib/validation";

type EmailInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "onInput">;

/** Email field for accounts being created or edited, with the app's email rule. */
export function EmailInput(props: EmailInputProps) {
  return (
    <input
      autoComplete="email"
      {...props}
      type="email"
      onInput={(event) => {
        const input = event.currentTarget;
        const email = input.value.trim();
        const unchanged = email === input.defaultValue;
        input.setCustomValidity((email && !unchanged && emailError(email)) || "");
      }}
    />
  );
}
