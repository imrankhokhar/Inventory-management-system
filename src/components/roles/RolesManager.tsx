"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { RoleForm } from "@/components/roles/RoleForm";
import { askConfirm } from "@/components/layout/ConfirmDialog";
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

const CARD_TONES = ["tone-pink", "tone-blue", "tone-peach", "tone-violet", "tone-green"];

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
        icon="roles"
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
              className="btn btn-primary"
            >
              <Plus className="h-4 w-4" />
              Add Role
            </button>
          ) : undefined
        }
      />

      {error && (
        <p className="alert alert-error">
          {error}
        </p>
      )}

      {mode !== "list" && canManage && (
        <div className="surface-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              {mode === "create" ? "Add Role" : "Edit Role"}
            </h2>
            <button
              type="button"
              onClick={() => setMode("list")}
              className="icon-btn"
              aria-label="Close form"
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
        {roles.map((role, index) => (
          <div
            key={role.id}
            className={`surface-card tone-card p-6 ${CARD_TONES[index % CARD_TONES.length]}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  {role.name}
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  {role.description || "No description"}
                </p>
                <p className="mt-2 text-xs text-slate-600">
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
                    className="icon-btn"
                    aria-label={`Edit ${role.name}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setError("");
                      const confirmed = await askConfirm({
                        title: `Delete the ${role.name} role?`,
                        message: "This cannot be undone.",
                        confirmLabel: "Delete",
                      });
                      if (!confirmed) return;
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
                    className="icon-btn icon-btn-danger"
                    aria-label={`Delete ${role.name}`}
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
                  className="rounded-full bg-[var(--panel)] px-3 py-1 text-xs text-slate-900"
                >
                  {name}
                </span>
              ))}
              {role.permissionNames.length > 8 && (
                <span className="rounded-full bg-[var(--panel)] px-3 py-1 text-xs text-slate-900">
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
