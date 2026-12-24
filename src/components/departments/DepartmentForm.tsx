"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  createDepartment,
  updateDepartment,
  type DepartmentFormState,
} from "@/app/actions/departments";

type DepartmentFormProps = {
  department?: {
    id: string;
    name: string;
    description: string | null;
  };
  onSuccess?: () => void;
};

const initialState: DepartmentFormState = {};

export function DepartmentForm({ department, onSuccess }: DepartmentFormProps) {
  const router = useRouter();
  const isEdit = Boolean(department);
  const action = isEdit
    ? updateDepartment.bind(null, department!.id)
    : createDepartment;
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
          Department Name *
        </label>
        <input
          name="name"
          required
          defaultValue={department?.name ?? ""}
          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none ring-teal-500 focus:ring-2"
        />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
          Description
        </label>
        <textarea
          name="description"
          rows={2}
          defaultValue={department?.description ?? ""}
          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none ring-teal-500 focus:ring-2"
        />
      </div>
      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="rounded-lg bg-teal-50 px-3 py-2 text-sm text-teal-700">
          Department saved successfully.
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60"
      >
        {pending ? "Saving..." : isEdit ? "Update Department" : "Add Department"}
      </button>
    </form>
  );
}
