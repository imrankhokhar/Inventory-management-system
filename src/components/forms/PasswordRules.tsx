import { Check } from "lucide-react";
import { checkNewPassword } from "@/lib/validation";

/** One per rule; a segment fills each time a rule is met. */
const SEGMENTS = [1, 2, 3, 4, 5];

/** Colorful progress bar and one sentence saying what a new password still needs. */
export function PasswordRules({ password }: { password: string }) {
  const { met, missing } = checkNewPassword(password);

  let hint = `Add ${missing}.`;
  if (!password) {
    hint = "Use 8 or more characters, with upper and lower case letters, a number and a symbol.";
  }

  return (
    <div className="mt-3" data-met={met}>
      <div aria-hidden className="grid grid-cols-5 gap-1.5">
        {SEGMENTS.map((segment) => (
          <span
            key={segment}
            className="h-1.5 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--muted)_22%,transparent)]"
          >
            <span
              className="block h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none"
              style={{
                backgroundColor: `var(--segment-${segment}, var(--accent))`,
                width: segment <= met ? "100%" : "0%",
              }}
            />
          </span>
        ))}
      </div>
      {/* Two lines tall, so the form doesn't move while typing. */}
      <p aria-live="polite" className="mt-2 min-h-10 text-[13px] leading-5 text-[var(--muted)]">
        {!missing ? (
          <span className="flex items-center gap-1.5 font-semibold text-[var(--ok)]">
            <Check aria-hidden className="h-4 w-4" />
            Password meets all the rules
          </span>
        ) : (
          hint
        )}
      </p>
    </div>
  );
}
