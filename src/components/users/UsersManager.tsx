"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { UserForm } from "@/components/users/UserForm";
import { askConfirm } from "@/components/layout/ConfirmDialog";
import { PageHeader } from "@/components/layout/PageHeader";
import { statusBadgeClass } from "@/lib/inventory-meta";

type UserRow = {
  id: string;
  name: string;
  email: string;
  roleId: string;
  roleName: string;
  active: boolean;
  manageable: boolean;
  createdAt: string;
};

type Role = { id: string; name: string };

type UsersManagerProps = {
  users: UserRow[];
  roles: Role[];
  currentUserId: string;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  deleteUserAction: (id: string) => Promise<{ error?: string }>;
};

export function UsersManager({
  users,
  roles,
  currentUserId,
  canCreate,
  canEdit,
  canDelete,
  deleteUserAction,
}: UsersManagerProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"list" | "create" | "edit">("list");
  const [editing, setEditing] = useState<UserRow | null>(null);
  const [error, setError] = useState("");

  return (
    <div className="space-y-6">
      <PageHeader
        icon="users"
        title="Users"
        description="Manage user accounts and assign roles across the system."
        actions={
          canCreate && mode === "list" ? (
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setMode("create");
              }}
              className="btn btn-primary"
            >
              <Plus className="h-4 w-4" />
              Add User
            </button>
          ) : undefined
        }
      />

      {error && (
        <p className="alert alert-error">{error}</p>
      )}

      {mode !== "list" && (
        <div className="surface-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              {mode === "create" ? "Add User" : "Edit User"}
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
          <UserForm
            key={editing?.id ?? "new"}
            roles={roles}
            isSelf={editing?.id === currentUserId}
            user={
              editing
                ? {
                    id: editing.id,
                    name: editing.name,
                    email: editing.email,
                    roleId: editing.roleId,
                    active: editing.active,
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

      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="table-head">
              <tr>
                <th className="px-5 py-3.5 font-medium">Name</th>
                <th className="px-5 py-3.5 font-medium">Email</th>
                <th className="px-5 py-3.5 font-medium">Role</th>
                <th className="px-5 py-3.5 font-medium">Status</th>
                {(canEdit || canDelete) && (
                  <th className="px-5 py-3.5 font-medium">Actions</th>
                )}
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-t border-slate-100">
                  <td className="px-5 py-3 font-medium text-slate-900">
                    {user.name}
                  </td>
                  <td className="px-5 py-3 text-slate-600">{user.email}</td>
                  <td className="px-5 py-3 text-slate-600">{user.roleName}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        user.active
                          ? statusBadgeClass("Active")
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {user.active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  {(canEdit || canDelete) && (
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        {canEdit && user.manageable && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditing(user);
                              setMode("edit");
                            }}
                            className="icon-btn"
                            aria-label={`Edit ${user.name}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        )}
                        {canDelete && user.manageable && user.id !== currentUserId && (
                          <button
                            type="button"
                            onClick={async () => {
                              setError("");
                              const confirmed = await askConfirm({
                                title: `Delete ${user.name}?`,
                                message: "Their account will be deleted. This cannot be undone.",
                                confirmLabel: "Delete",
                              });
                              if (!confirmed) return;
                              const result = await deleteUserAction(user.id);
                              if (result.error) setError(result.error);
                              router.refresh();
                            }}
                            className="icon-btn icon-btn-danger"
                            aria-label={`Delete ${user.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
