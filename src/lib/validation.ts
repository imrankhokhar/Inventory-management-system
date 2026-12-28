// Email and password rules, shared by the forms and the server actions.

const EMAIL_PATTERN =
  /^[a-z0-9_%+'-]+(\.[a-z0-9_%+'-]+)*@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;

/** Returns what is wrong with an email address, or null if it is fine. */
export function emailError(email: string) {
  return email.length <= 254 && EMAIL_PATTERN.test(email)
    ? null
    : "Enter a valid email address, like name@example.com.";
}

export const PASSWORD_RULES = [
  { label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { label: "An uppercase letter", test: (p: string) => /[A-Z]/.test(p) },
  { label: "A lowercase letter", test: (p: string) => /[a-z]/.test(p) },
  { label: "A number", test: (p: string) => /[0-9]/.test(p) },
  {
    label: "A special character (like ! @ # $)",
    test: (p: string) => /[^\p{L}\p{N}\s]/u.test(p),
  },
];

/** Supabase Auth ignores or rejects anything past this many bytes. */
const MAX_PASSWORD_BYTES = 72;

/**
 * Returns what is wrong with a new password, or null if it is fine. Only for
 * new passwords: at login, older and weaker ones must keep working.
 */
export function newPasswordError(password: string) {
  const missing = PASSWORD_RULES.filter((rule) => !rule.test(password));
  if (missing.length > 0) {
    return `Password needs: ${missing.map((rule) => rule.label.toLowerCase()).join(", ")}.`;
  }
  if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) {
    return "Password is too long. Use 72 characters or fewer.";
  }
  return null;
}
