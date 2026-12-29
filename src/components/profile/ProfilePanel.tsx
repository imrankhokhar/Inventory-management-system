"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  changePassword,
  updateProfile,
  type SettingsFormState,
} from "@/app/actions/settings";
import { PasswordInput } from "@/components/forms/PasswordInput";

type ProfilePanelProps = {
  name: string;
  email: string;
  roleName: string;
  initialTab: "profile" | "password";
};

const initialState: SettingsFormState = {};

export function ProfilePanel({
  name,
  email,
  roleName,
  initialTab,
}: ProfilePanelProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"profile" | "password">(initialTab);
  const [profileState, profileAction, profilePending] = useActionState(
    updateProfile,
    initialState
  );
  const [passwordState, passwordAction, passwordPending] = useActionState(
    changePassword,
    initialState
  );

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (profileState.success) router.refresh();
  }, [profileState.success, router]);

  return (
    <div className="surface-card overflow-hidden">
      <div className="flex border-b border-slate-100">
        <button
          type="button"
          onClick={() => setTab("profile")}
          className={`flex-1 px-4 py-3.5 text-sm font-medium transition ${
            tab === "profile"
              ? "border-b-4 border-teal-600 text-teal-700"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Profile
        </button>
        <button
          type="button"
          onClick={() => setTab("password")}
          className={`flex-1 px-4 py-3.5 text-sm font-medium transition ${
            tab === "password"
              ? "border-b-4 border-teal-600 text-teal-700"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Change password
        </button>
      </div>

      <div className="p-6 md:p-8">
        {tab === "profile" ? (
          <form action={profileAction} className="space-y-5">
            <div className="flex items-center gap-4 rounded-2xl bg-slate-50 px-4 py-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[image:var(--button)] text-lg font-semibold text-[var(--button-ink)]">
                {name
                  .split(" ")
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div>
                <p className="font-medium text-slate-900">{name}</p>
                <p className="text-sm text-slate-500">{roleName}</p>
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Full name
              </label>
              <input
                name="name"
                defaultValue={name}
                required
                className="field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Email
              </label>
              <input
                value={email}
                disabled
                className="field"
              />
            </div>
            {profileState.error && (
              <p className="alert alert-error">
                {profileState.error}
              </p>
            )}
            {profileState.success && (
              <p className="alert alert-ok">
                {profileState.message}
              </p>
            )}
            <button
              type="submit"
              disabled={profilePending}
              className="btn btn-primary"
            >
              {profilePending ? "Saving..." : "Save profile"}
            </button>
          </form>
        ) : (
          <form action={passwordAction} className="space-y-5">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Current password
              </label>
              <PasswordInput
                name="currentPassword"
                required
                className="field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                New password
              </label>
              <PasswordInput
                name="newPassword"
                required
                isNew
                className="field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Confirm new password
              </label>
              <PasswordInput
                name="confirmPassword"
                required
                matches="newPassword"
                className="field"
              />
            </div>
            {passwordState.error && (
              <p className="alert alert-error">
                {passwordState.error}
              </p>
            )}
            {passwordState.success && (
              <p className="alert alert-ok">
                {passwordState.message}
              </p>
            )}
            <button
              type="submit"
              disabled={passwordPending}
              className="btn btn-primary"
            >
              {passwordPending ? "Updating..." : "Change password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
