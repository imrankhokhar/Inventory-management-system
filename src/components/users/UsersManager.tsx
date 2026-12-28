"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { UserForm } from "@/components/users/UserForm";
import { PageHeader } from "@/components/layout/PageHeader";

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
        eyebrow="Access"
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
              className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-lg shadow-black/10 hover:bg-slate-100"
            >
              <Plus className="h-4 w-4" />
              Add User
            </button>
          ) : undefined
        }
      />

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      {mode !== "list" && (
        <div className="surface-card rounded-3xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              {mode === "create" ? "Add User" : "Edit User"}
            </h2>
            <button
              type="button"
              onClick={() => setMode("list")}
              className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50"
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

      <div className="surface-card overflow-hidden rounded-3xl">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50/80 text-slate-500">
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
                          ? "bg-teal-50 text-teal-700"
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
                            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        )}
                        {canDelete && user.manageable && user.id !== currentUserId && (
                          <button
                            type="button"
                            onClick={async () => {
                              setError("");
                              if (
                                confirm(
                                  `Delete user ${user.name}? This cannot be undone.`
                                )
                              ) {
                                const result = await deleteUserAction(user.id);
                                if (result.error) setError(result.error);
                                router.refresh();
                              }
                            }}
                            className="rounded-lg border border-red-100 p-2 text-red-600 hover:bg-red-50"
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
