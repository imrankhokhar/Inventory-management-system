"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { DepartmentForm } from "@/components/departments/DepartmentForm";

type DepartmentRow = {
  id: string;
  name: string;
  description: string | null;
  inventoryCount: number;
};

type DepartmentsManagerProps = {
  departments: DepartmentRow[];
  canManage: boolean;
  deleteDepartmentAction: (id: string) => Promise<void>;
};

export function DepartmentsManager({
  departments,
  canManage,
  deleteDepartmentAction,
}: DepartmentsManagerProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"list" | "create" | "edit">("list");
  const [editing, setEditing] = useState<DepartmentRow | null>(null);
  const [error, setError] = useState("");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          {departments.length} department{departments.length === 1 ? "" : "s"}
        </p>
        {canManage && mode === "list" && (
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setMode("create");
            }}
            className="inline-flex items-center gap-2 rounded-2xl bg-teal-600 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-teal-600/20 hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" />
            Add Department
          </button>
        )}
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {mode !== "list" && canManage && (
        <div className="surface-card rounded-3xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-slate-900">
              {mode === "create" ? "Add Department" : "Edit Department"}
            </h3>
            <button
              type="button"
              onClick={() => setMode("list")}
              className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <DepartmentForm
            department={
              editing
                ? {
                    id: editing.id,
                    name: editing.name,
                    description: editing.description,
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
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50/80 text-slate-500">
            <tr>
              <th className="px-5 py-3.5 font-medium">Name</th>
              <th className="px-5 py-3.5 font-medium">Description</th>
              <th className="px-5 py-3.5 font-medium">Items</th>
              {canManage && <th className="px-5 py-3.5 font-medium">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {departments.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-5 py-8 text-center text-slate-500">
                  No departments yet.
                </td>
              </tr>
            ) : (
              departments.map((department) => (
                <tr
                  key={department.id}
                  className="border-t border-slate-100/80 transition hover:bg-slate-50/50"
                >
                  <td className="px-5 py-3.5 font-medium text-slate-900">
                    {department.name}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {department.description || "—"}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {department.inventoryCount}
                  </td>
                  {canManage && (
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(department);
                            setMode("edit");
                          }}
                          className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-white"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            setError("");
                            if (!confirm(`Delete department "${department.name}"?`)) {
                              return;
                            }
                            try {
                              await deleteDepartmentAction(department.id);
                              router.refresh();
                            } catch (err) {
                              setError(
                                err instanceof Error
                                  ? err.message
                                  : "Failed to delete department."
                              );
                            }
                          }}
                          className="rounded-xl border border-red-100 p-2 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
