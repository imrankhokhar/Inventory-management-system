"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { RoleForm } from "@/components/roles/RoleForm";
import { PageHeader } from "@/components/layout/PageHeader";

type Permission = {
  id: string;
  key: string;
  name: string;
  description: string | null;
};

type RoleRow = {
  id: string;
  name: string;
  description: string | null;
  userCount: number;
  permissionIds: string[];
  permissionNames: string[];
};

type RolesManagerProps = {
  roles: RoleRow[];
  permissions: Permission[];
  canManage: boolean;
  deleteRoleAction: (id: string) => Promise<void>;
};

export function RolesManager({
  roles,
  permissions,
  canManage,
  deleteRoleAction,
}: RolesManagerProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"list" | "create" | "edit">("list");
  const [editing, setEditing] = useState<RoleRow | null>(null);
  const [error, setError] = useState("");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Security"
        title="Roles & Permissions"
        description="Define roles and control what each role can access."
        actions={
          canManage && mode === "list" ? (
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setMode("create");
              }}
              className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-lg shadow-black/10 hover:bg-slate-100"
            >
              <Plus className="h-4 w-4" />
              Add Role
            </button>
          ) : undefined
        }
      />

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {mode !== "list" && canManage && (
        <div className="surface-card rounded-3xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              {mode === "create" ? "Add Role" : "Edit Role"}
            </h2>
            <button
              type="button"
              onClick={() => setMode("list")}
              className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <RoleForm
            permissions={permissions}
            role={
              editing
                ? {
                    id: editing.id,
                    name: editing.name,
                    description: editing.description,
                    permissionIds: editing.permissionIds,
                  }
                : undefined
            }
            onSuccess={() => {
              setMode("list");
              setEditing(null);
            }}
          />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {roles.map((role) => (
          <div
            key={role.id}
            className="surface-card rounded-3xl p-5 transition hover:-translate-y-0.5 hover:shadow-lg"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  {role.name}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {role.description || "No description"}
                </p>
                <p className="mt-2 text-xs text-slate-400">
                  {role.userCount} user{role.userCount === 1 ? "" : "s"} ·{" "}
                  {role.permissionIds.length} permission
                  {role.permissionIds.length === 1 ? "" : "s"}
                </p>
              </div>
              {canManage && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(role);
                      setMode("edit");
                    }}
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setError("");
                      if (!confirm(`Delete role ${role.name}?`)) return;
                      try {
                        await deleteRoleAction(role.id);
                        router.refresh();
                      } catch (err) {
                        setError(
                          err instanceof Error
                            ? err.message
                            : "Failed to delete role."
                        );
                      }
                    }}
                    className="rounded-lg border border-red-100 p-2 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {role.permissionNames.slice(0, 8).map((name) => (
                <span
                  key={name}
                  className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600"
                >
                  {name}
                </span>
              ))}
              {role.permissionNames.length > 8 && (
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">
                  +{role.permissionNames.length - 8} more
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
