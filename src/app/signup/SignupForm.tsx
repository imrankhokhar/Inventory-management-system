"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { Lock, LockKeyhole, Mail, UserRound } from "lucide-react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  AuthError,
  AuthField,
  AuthLayout,
  AuthSubmit,
  authLinkClass,
} from "@/components/auth/AuthLayout";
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
    <AuthLayout
      logoUrl={logoUrl}
      appName={appName}
      title="Welcome aboard"
      subtitle="Create your account to get started"
    >
      <form action={formAction} className="mt-7 space-y-5">
        <AuthField id="name" label="Full name" icon={UserRound}>
          {(className) => (
            <input
              id="name"
              name="name"
              required
              autoComplete="name"
              className={className}
            />
          )}
        </AuthField>
        <AuthField id="email" label="Email" icon={Mail}>
          {(className) => (
            <EmailInput
              id="email"
              name="email"
              required
              className={className}
            />
          )}
        </AuthField>
        <AuthField id="password" label="Password" icon={Lock}>
          {(className) => (
            <PasswordInput
              id="password"
              name="password"
              required
              isNew
              className={className}
            />
          )}
        </AuthField>
        <AuthField id="confirmPassword" label="Confirm password" icon={LockKeyhole}>
          {(className) => (
            <PasswordInput
              id="confirmPassword"
              name="confirmPassword"
              required
              matches="password"
              className={className}
            />
          )}
        </AuthField>

        {state.error && <AuthError>{state.error}</AuthError>}
        {state.success && (
          <p role="status" className="text-center text-sm font-semibold text-[var(--ok)]">
            Account created. Signing you in...
          </p>
        )}

        <AuthSubmit pending={pending}>
          {pending ? "Creating account..." : "Create account"}
        </AuthSubmit>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--muted)]">
        Already have an account?{" "}
        <Link href="/login" className={authLinkClass}>
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
