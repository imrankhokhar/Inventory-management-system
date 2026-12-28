"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { PasswordInput } from "@/components/forms/PasswordInput";
import { safeRedirectPath } from "@/lib/safe-redirect";

type LoginFormProps = {
  logoUrl?: string | null;
  appName: string;
};

export function LoginForm({ logoUrl, appName }: LoginFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = safeRedirectPath(searchParams.get("callbackUrl"));
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");

    const formData = new FormData(event.currentTarget);
    const result = await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirect: false,
    });

    setPending(false);

    if (result?.error) {
      setError("Invalid email or password.");
      return;
    }

    router.push(callbackUrl);
    router.refresh();
  }

  return (
    <div className="w-full max-w-[520px] overflow-hidden rounded-[32px] border border-white/70 bg-white shadow-[0_30px_80px_rgba(15,23,42,0.16)] dark:border-slate-700/80 dark:bg-slate-950 dark:shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
      <div className="brand-banner relative overflow-hidden px-8 pb-8 pt-8 text-center text-white">
        <div className="auth-glow brand-banner-glow pointer-events-none absolute -left-10 -top-16 h-40 w-40 rounded-full blur-3xl" />
        <div className="auth-glow brand-banner-glow-soft pointer-events-none absolute -bottom-16 -right-8 h-40 w-40 rounded-full blur-3xl" />
        <BrandLogo
          logoUrl={logoUrl}
          appName={appName}
          size="lg"
          showName={false}
          layout="stacked"
          className="relative mx-auto w-full"
        />
        <h1 className="relative mt-6 font-display text-[1.55rem] font-semibold leading-none tracking-tight sm:text-[1.75rem]">
          {appName}
        </h1>
        <p className="relative mx-auto mt-2 max-w-xs text-sm leading-relaxed text-white/75">
          Welcome back. Sign in to continue.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-5 px-8 py-8">
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">
            Email
          </label>
          <input
            type="email"
            name="email"
            required
            autoComplete="email"
            className="w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3.5 text-sm outline-none ring-teal-500/30 transition focus:bg-white focus:ring-2 dark:border-slate-700 dark:bg-slate-900 dark:focus:bg-slate-900"
          />
        </div>
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">
            Password
          </label>
          <PasswordInput
            name="password"
            required
            autoComplete="current-password"
            className="w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3.5 text-sm outline-none ring-teal-500/30 transition focus:bg-white focus:ring-2 dark:border-slate-700 dark:bg-slate-900 dark:focus:bg-slate-900"
          />
        </div>

        {error && (
          <p className="rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-2xl bg-gradient-to-r from-teal-600 to-cyan-600 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-teal-600/25 transition hover:from-teal-500 hover:to-cyan-500 disabled:opacity-60"
        >
          {pending ? "Signing in..." : "Sign in"}
        </button>

        <p className="text-center text-sm text-slate-500 dark:text-slate-400">
          Need an account?{" "}
          <Link href="/signup" className="font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-300">
            Sign up
          </Link>
        </p>
      </form>
    </div>
  );
}
