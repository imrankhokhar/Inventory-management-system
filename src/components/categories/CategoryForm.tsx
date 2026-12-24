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
          defaultValue={category?.description ?? ""}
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
          Category saved successfully.
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60"
      >
        {pending ? "Saving..." : isEdit ? "Update Category" : "Add Category"}
      </button>
    </form>
  );
}
