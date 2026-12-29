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
          defaultValue={department?.description ?? ""}
          className="field"
        />
      </div>
      {state.error && (
        <p className="alert alert-error">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="alert alert-ok">
          Department saved successfully.
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="btn btn-primary"
      >
        {pending ? "Saving..." : isEdit ? "Update Department" : "Add Department"}
      </button>
    </form>
  );
}
