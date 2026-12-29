import type { ReactNode } from "react";
import Image from "next/image";
import {
  ArrowRight,
  Boxes,
  ChartColumn,
  ClipboardCheck,
  Package,
  Truck,
  type LucideIcon,
} from "lucide-react";

// The colors come from the scheme the Admin picked; see scheme-tokens.css.
const FIELD =
  "h-12 w-full rounded-[20px] border-2 border-[var(--field-line)] bg-[var(--field)] pl-12 pr-4 text-base text-[var(--ink)] outline-none transition-colors focus:border-[var(--field-focus)]";

export const authLinkClass =
  "font-semibold text-[var(--accent-text)] underline-offset-4 hover:underline";

const STICKERS: { icon: LucideIcon; className: string }[] = [
  { icon: Package, className: "right-[calc(50%+17rem)] top-[16%] -rotate-12 tone-peach" },
  { icon: ClipboardCheck, className: "left-[calc(50%+17rem)] top-[20%] rotate-[10deg] tone-blue" },
  { icon: Truck, className: "right-[calc(50%+19rem)] bottom-[18%] rotate-6 tone-pink" },
  { icon: ChartColumn, className: "left-[calc(50%+19rem)] bottom-[16%] -rotate-6 tone-violet" },
];

type AuthLayoutProps = {
  logoUrl?: string | null;
  appName: string;
  title: string;
  subtitle: string;
  children: ReactNode;
};

/** Page with a centered card, used by login and sign-up. */
export function AuthLayout({ logoUrl, appName, title, subtitle, children }: AuthLayoutProps) {
  return (
    <main className="auth-page relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-10">
      {STICKERS.map(({ icon: Icon, className }) => (
        <span
          key={className}
          aria-hidden
          className={`auth-sticker absolute hidden h-24 w-24 items-center justify-center rounded-[28px] bg-[color-mix(in_srgb,var(--panel)_75%,transparent)] shadow-[0_16px_36px_var(--shadow-tint)] lg:flex ${className}`}
        >
          <Icon className="h-11 w-11" strokeWidth={1.75} />
        </span>
      ))}

      <div className="relative w-full max-w-md rounded-[32px] bg-[var(--panel)] px-6 py-8 text-[var(--ink)] shadow-[0_28px_70px_var(--shadow-tint)] sm:px-10 sm:py-10">
        {logoUrl ? (
          <Image
            src={logoUrl}
            alt={appName}
            width={260}
            height={128}
            className="mx-auto h-32 w-auto max-w-full object-contain dark:rounded-3xl dark:bg-[#ffffff] dark:p-2"
            unoptimized
            priority
          />
        ) : (
          <div className="flex flex-col items-center gap-3">
            <span className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-[image:var(--button)] text-[var(--button-ink)]">
              <Boxes aria-hidden className="h-8 w-8" />
            </span>
            <p className="font-display font-semibold">{appName}</p>
          </div>
        )}
        <h1 className="mt-5 text-center font-display text-[1.75rem] font-semibold leading-tight">
          {title}
        </h1>
        <p className="mt-1.5 text-center text-[var(--muted)]">{subtitle}</p>
        {children}
      </div>
    </main>
  );
}

export function AuthField({
  id,
  label,
  icon: Icon,
  children,
}: {
  id: string;
  label: string;
  icon: LucideIcon;
  /** Renders the input with the class name it is given. */
  children: (className: string) => ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        {children(FIELD)}
        <Icon
          aria-hidden
          className="pointer-events-none absolute left-4 top-3.5 h-5 w-5 text-[var(--field-focus)]"
        />
      </div>
    </div>
  );
}

export function AuthError({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="alert alert-error">
      {children}
    </p>
  );
}

export function AuthSubmit({ pending, children }: { pending: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="group flex h-13 w-full items-center justify-center gap-2 rounded-full bg-[image:var(--button)] px-5 text-base font-semibold text-[var(--button-ink)] shadow-[0_12px_26px_var(--shadow-tint)] outline-none transition hover:brightness-110 focus-visible:ring-4 focus-visible:ring-[color-mix(in_srgb,var(--accent)_45%,transparent)] disabled:opacity-60"
    >
      {children}
      {!pending && (
        <ArrowRight
          aria-hidden
          className="h-5 w-5 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
        />
      )}
    </button>
  );
}
