"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createRole, updateRole, type RoleFormState } from "@/app/actions/roles";

type Permission = {
  id: string;
  key: string;
  name: string;
  description: string | null;
};

type RoleFormProps = {
  permissions: Permission[];
  role?: {
    id: string;
    name: string;
    description: string | null;
    permissionIds: string[];
  };
  onSuccess?: () => void;
};

const initialState: RoleFormState = {};

export function RoleForm({ permissions, role, onSuccess }: RoleFormProps) {
  const router = useRouter();
  const isEdit = Boolean(role);
  const action = isEdit ? updateRole.bind(null, role!.id) : createRole;
  const [state, formAction, pending] = useActionState(action, initialState);

  useEffect(() => {
    if (state.success) {
      router.refresh();
      onSuccess?.();
    }
  }, [state.success, onSuccess, router]);

  const grouped = permissions.reduce<Record<string, Permission[]>>((acc, p) => {
    const group = p.key.split(".")[0];
    acc[group] = acc[group] ?? [];
    acc[group].push(p);
    return acc;
  }, {});

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
          Role Name *
        </label>
        <input
          name="name"
          required
          defaultValue={role?.name ?? ""}
          className="field"
        />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
          Description
        </label>
        <textarea
          name="description"
          rows={2}
          defaultValue={role?.description ?? ""}
          className="field"
        />
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-slate-700">Permissions</p>
        <div className="max-h-72 space-y-4 overflow-y-auto rounded-lg border border-slate-200 p-4">
          {Object.entries(grouped).map(([group, items]) => (
            <div key={group}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                {group}
              </p>
              <div className="space-y-2">
                {items.map((permission) => (
                  <label
                    key={permission.id}
                    className="flex items-start gap-2 text-sm text-slate-700"
                  >
                    <input
                      type="checkbox"
                      name="permissionIds"
                      value={permission.id}
                      defaultChecked={role?.permissionIds.includes(permission.id)}
                      className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                    />
                    <span>
                      <span className="font-medium">{permission.name}</span>
                      {permission.description && (
                        <span className="block text-xs text-slate-500">
                          {permission.description}
                        </span>
                      )}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {state.error && (
        <p className="alert alert-error">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="alert alert-ok">
          Role saved successfully.
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="btn btn-primary"
      >
        {pending ? "Saving..." : isEdit ? "Update Role" : "Add Role"}
      </button>
    </form>
  );
}
