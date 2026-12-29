"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { Lock, Mail } from "lucide-react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AuthError,
  AuthField,
  AuthLayout,
  AuthSubmit,
  authLinkClass,
} from "@/components/auth/AuthLayout";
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
    <AuthLayout
      logoUrl={logoUrl}
      appName={appName}
      title="Welcome back"
      subtitle="Sign in to continue"
    >
      <form onSubmit={onSubmit} className="mt-7 space-y-5">
        <AuthField id="email" label="Email" icon={Mail}>
          {(className) => (
            <input
              id="email"
              type="email"
              name="email"
              required
              autoComplete="email"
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
              className={className}
            />
          )}
        </AuthField>

        {error && <AuthError>{error}</AuthError>}

        <AuthSubmit pending={pending}>{pending ? "Signing in..." : "Sign in"}</AuthSubmit>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--muted)]">
        New here?{" "}
        <Link href="/signup" className={authLinkClass}>
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
