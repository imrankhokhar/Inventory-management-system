"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { EmailInput } from "@/components/forms/EmailInput";
import { PasswordInput } from "@/components/forms/PasswordInput";
import { signupUser, type SignupFormState } from "@/app/actions/auth";
import { AFTER_LOGIN_PATH } from "@/lib/safe-redirect";

type SignupFormProps = {
  logoUrl?: string | null;
  appName: string;
};

type SignupState = SignupFormState & { redirectTo?: string };

const initialState: SignupState = {};

/** Creates the account, then signs in with it. */
async function signupAndSignIn(
  prev: SignupState,
  formData: FormData
): Promise<SignupState> {
  const result = await signupUser(prev, formData);
  if (!result.success) return result;

  const login = await signIn("credentials", {
    email: formData.get("email"),
    password: formData.get("password"),
    redirect: false,
  }).catch(() => null);

  // The account exists either way; if signing in failed, let them log in.
  return {
    success: true,
    redirectTo: login && !login.error ? AFTER_LOGIN_PATH : "/login",
  };
}

export function SignupForm({ logoUrl, appName }: SignupFormProps) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(
    signupAndSignIn,
    initialState
  );

  useEffect(() => {
    if (state.redirectTo) {
      router.push(state.redirectTo);
      router.refresh();
    }
  }, [state.redirectTo, router]);

  return (
    <div className="w-full max-w-md overflow-hidden rounded-[28px] border border-white/70 bg-white/90 shadow-2xl shadow-slate-900/10 backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/90">
      <div className="brand-banner relative overflow-hidden px-8 py-10 text-white">
        <div className="auth-glow brand-banner-glow pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full blur-3xl" />
        <BrandLogo
          logoUrl={logoUrl}
          appName={appName}
          size="lg"
          showName={false}
          layout="stacked"
          className="relative mx-auto w-full"
        />
        <h1 className="relative mt-6 text-center font-display text-[1.55rem] font-semibold leading-none tracking-tight sm:text-[1.75rem]">
          {appName}
        </h1>
        <p className="relative mx-auto mt-2 max-w-xs text-center text-sm leading-relaxed text-white/75">
          Create your account to access the inventory workspace.
        </p>
      </div>

      <form action={formAction} className="space-y-4 px-8 py-8">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Full name
          </label>
          <input
            name="name"
            required
            className="w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm outline-none ring-teal-500/30 transition focus:bg-white focus:ring-2"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Email
          </label>
          <EmailInput
            name="email"
            required
            className="w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm outline-none ring-teal-500/30 transition focus:bg-white focus:ring-2"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Password
          </label>
          <PasswordInput
            name="password"
            required
            isNew
            className="w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm outline-none ring-teal-500/30 transition focus:bg-white focus:ring-2"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Confirm password
          </label>
          <PasswordInput
            name="confirmPassword"
            required
            matches="password"
            className="w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm outline-none ring-teal-500/30 transition focus:bg-white focus:ring-2"
          />
        </div>

        {state.error && (
          <p className="rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {state.error}
          </p>
        )}
        {state.success && (
          <p className="rounded-2xl bg-teal-50 px-3 py-2 text-sm text-teal-700">
            Account created. Redirecting...
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-2xl bg-gradient-to-r from-teal-600 to-cyan-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-teal-600/25 transition hover:from-teal-500 hover:to-cyan-500 disabled:opacity-60"
        >
          {pending ? "Creating account..." : "Create account"}
        </button>

        <p className="text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-teal-700 hover:text-teal-800">
            Sign in
          </Link>
        </p>
      </form>
    </div>
  );
}
