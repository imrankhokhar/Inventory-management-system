"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  createCategory,
  updateCategory,
  type CategoryFormState,
} from "@/app/actions/categories";

type CategoryFormProps = {
  category?: {
    id: string;
    name: string;
    description: string | null;
  };
  onSuccess?: () => void;
};

const initialState: CategoryFormState = {};

export function CategoryForm({ category, onSuccess }: CategoryFormProps) {
  const router = useRouter();
  const isEdit = Boolean(category);
  const action = isEdit
    ? updateCategory.bind(null, category!.id)
    : createCategory;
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
          Category Name *
        </label>
        <input
          name="name"
          required
          defaultValue={category?.name ?? ""}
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
          defaultValue={category?.description ?? ""}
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
          Category saved successfully.
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="btn btn-primary"
      >
        {pending ? "Saving..." : isEdit ? "Update Category" : "Add Category"}
      </button>
    </form>
  );
}
