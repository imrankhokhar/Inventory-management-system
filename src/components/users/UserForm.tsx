"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createUser, updateUser, type UserFormState } from "@/app/actions/users";
import { EmailInput } from "@/components/forms/EmailInput";
import { PasswordInput } from "@/components/forms/PasswordInput";

type Role = { id: string; name: string };

type UserFormProps = {
  roles: Role[];
  user?: {
    id: string;
    name: string;
    email: string;
    roleId: string;
    active: boolean;
  };
  isSelf?: boolean;
  onSuccess?: () => void;
};

const initialState: UserFormState = {};

export function UserForm({ roles, user, isSelf = false, onSuccess }: UserFormProps) {
  const router = useRouter();
  const isEdit = Boolean(user);
  const action = isEdit ? updateUser.bind(null, user!.id) : createUser;
  const [state, formAction, pending] = useActionState(action, initialState);

  useEffect(() => {
    if (state.success) {
      router.refresh();
      onSuccess?.();
    }
  }, [state.success, onSuccess, router]);

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
          Full Name *
        </label>
        <input
          name="name"
          required
          defaultValue={user?.name ?? ""}
          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none ring-teal-500 focus:ring-2"
        />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
          Email *
        </label>
        <EmailInput
          name="email"
          autoComplete="off"
          required
          defaultValue={user?.email ?? ""}
          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none ring-teal-500 focus:ring-2"
        />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
          Role *
        </label>
        {/* Disabled fields aren't submitted, so send your own values unchanged. */}
        {isSelf && <input type="hidden" name="roleId" value={user?.roleId ?? ""} />}
        <select
          name={isSelf ? undefined : "roleId"}
          required
          disabled={isSelf}
          defaultValue={user?.roleId ?? ""}
          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none ring-teal-500 focus:ring-2 disabled:opacity-60"
        >
          <option value="" disabled>
            Select role
          </option>
          {roles.map((role) => (
            <option key={role.id} value={role.id}>
              {role.name}
            </option>
          ))}
        </select>
        {isSelf && (
          <p className="mt-1.5 text-xs text-slate-500">
            You can&apos;t change your own role or deactivate yourself. Ask another Admin.
          </p>
        )}
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
          Password {isEdit ? "(leave blank to keep)" : "*"}
        </label>
        <PasswordInput
          name="password"
          required={!isEdit}
          isNew
          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none ring-teal-500 focus:ring-2"
        />
      </div>
      {isSelf && <input type="hidden" name="active" value="on" />}
      {isEdit && !isSelf && (
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            name="active"
            defaultChecked={user?.active ?? true}
            className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
          />
          Active account
        </label>
      )}
      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="rounded-lg bg-teal-50 px-3 py-2 text-sm text-teal-700">
          User saved successfully.
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60"
      >
        {pending ? "Saving..." : isEdit ? "Update User" : "Add User"}
      </button>
    </form>
  );
}
