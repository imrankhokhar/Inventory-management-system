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
    <div className="surface-card overflow-hidden rounded-3xl">
      <div className="flex border-b border-slate-100">
        <button
          type="button"
          onClick={() => setTab("profile")}
          className={`flex-1 px-4 py-3.5 text-sm font-medium transition ${
            tab === "profile"
              ? "border-b-2 border-teal-600 text-teal-700"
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
              ? "border-b-2 border-teal-600 text-teal-700"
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
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-teal-500 to-cyan-600 text-lg font-semibold text-white">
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
                className="w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm outline-none ring-teal-500/30 focus:ring-2"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Email
              </label>
              <input
                value={email}
                disabled
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-500"
              />
            </div>
            {profileState.error && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
                {profileState.error}
              </p>
            )}
            {profileState.success && (
              <p className="rounded-xl bg-teal-50 px-3 py-2 text-sm text-teal-700">
                {profileState.message}
              </p>
            )}
            <button
              type="submit"
              disabled={profilePending}
              className="rounded-2xl bg-teal-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60"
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
                className="w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm outline-none ring-teal-500/30 focus:ring-2"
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
                className="w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm outline-none ring-teal-500/30 focus:ring-2"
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
                className="w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm outline-none ring-teal-500/30 focus:ring-2"
              />
            </div>
            {passwordState.error && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
                {passwordState.error}
              </p>
            )}
            {passwordState.success && (
              <p className="rounded-xl bg-teal-50 px-3 py-2 text-sm text-teal-700">
                {passwordState.message}
              </p>
            )}
            <button
              type="submit"
              disabled={passwordPending}
              className="rounded-2xl bg-teal-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60"
            >
              {passwordPending ? "Updating..." : "Change password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
