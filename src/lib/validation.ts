// Email and password rules, shared by the forms and the server actions.

const EMAIL_PATTERN =
  /^[a-z0-9_%+'-]+(\.[a-z0-9_%+'-]+)*@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;

/** Returns what is wrong with an email address, or null if it is fine. */
export function emailError(email: string) {
  return email.length <= 254 && EMAIL_PATTERN.test(email)
    ? null
    : "Enter a valid email address, like name@example.com.";
}

/** `missing` says what to add to meet the rule. */
export const PASSWORD_RULES = [
  {
    missing: (p: string) => `${8 - p.length} more character${p.length === 7 ? "" : "s"}`,
    test: (p: string) => p.length >= 8,
  },
  {
    missing: () => "an uppercase letter",
    test: (p: string) => /[A-Z]/.test(p),
  },
  {
    missing: () => "a lowercase letter",
    test: (p: string) => /[a-z]/.test(p),
  },
  {
    missing: () => "a number",
    test: (p: string) => /[0-9]/.test(p),
  },
  {
    missing: () => "a symbol like ! @ # $",
    test: (p: string) => /[^\p{L}\p{N}\s]/u.test(p),
  },
];

/** How many rules a new password meets, and what it still needs in words. */
export function checkNewPassword(password: string) {
  const missing = PASSWORD_RULES.filter((rule) => !rule.test(password)).map((rule) =>
    rule.missing(password)
  );
  return {
    met: PASSWORD_RULES.length - missing.length,
    missing: missing.join(", ").replace(/, ([^,]*)$/, " and $1"),
  };
}

/** Supabase Auth ignores or rejects anything past this many bytes. */
const MAX_PASSWORD_BYTES = 72;

/**
 * Returns what is wrong with a new password, or null if it is fine. Only for
 * new passwords: at login, older and weaker ones must keep working.
 */
export function newPasswordError(password: string) {
  const { missing } = checkNewPassword(password);
  if (missing) return `Password needs ${missing}.`;
  if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) {
    return "Password is too long. Use 72 characters or fewer.";
  }
  return null;
}
