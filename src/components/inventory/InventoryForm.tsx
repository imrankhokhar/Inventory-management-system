"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ImagePlus, Trash2 } from "lucide-react";
import {
  createInventory,
  updateInventory,
  type InventoryFormState,
} from "@/app/actions/inventory";
import {
  INVENTORY_CONDITIONS,
  INVENTORY_STATUSES,
} from "@/lib/inventory-meta";

type Option = {
  id: string;
  name: string;
};

type InventoryFormProps = {
  categories: Option[];
  departments: Option[];
  canManageCategories: boolean;
  canApproveChanges?: boolean;
  defaultDepartmentId?: string;
  inventory?: {
    id: string;
    sku: string;
    name: string;
    description: string | null;
    quantity: number;
    note: string | null;
    categoryId: string | null;
    departmentId: string | null;
    status: string;
    condition: string;
    imageUrl: string | null;
  };
  pendingChange?: {
    requestedStatus: string;
    requestedCondition: string;
    requestedByName: string;
  } | null;
};

const initialState: InventoryFormState = {};

export function InventoryForm({
  categories,
  departments,
  canManageCategories,
  canApproveChanges = false,
  defaultDepartmentId,
  inventory,
  pendingChange,
}: InventoryFormProps) {
  const router = useRouter();
  const isEdit = Boolean(inventory);
  const action = isEdit
    ? updateInventory.bind(null, inventory!.id)
    : createInventory;

  const [state, formAction, pending] = useActionState(action, initialState);
  const [categoryMode, setCategoryMode] = useState<"existing" | "new">(
    "existing"
  );
  const [selectedCategory, setSelectedCategory] = useState(
    inventory?.categoryId ?? ""
  );
  const [departmentMode, setDepartmentMode] = useState<"existing" | "new">(
    "existing"
  );
  const [selectedDepartment, setSelectedDepartment] = useState(
    inventory?.departmentId ?? defaultDepartmentId ?? ""
  );
  // Approvers start from the current values, so saving another change never
  // approves a request by accident. Requesters see what they asked for.
  const prefilledRequest = canApproveChanges ? null : pendingChange;
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const shownImage = preview || (!removeImage ? inventory?.imageUrl : null);

  useEffect(() => {
    if (state.success) {
      router.push(state.redirectTo || "/inventories");
      router.refresh();
    }
  }, [state.success, state.redirectTo, router]);

  return (
    <form action={formAction} className="space-y-5">
      {isEdit && (
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Inventory ID (SKU)
          </label>
          <input
            value={inventory?.sku}
            disabled
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-600"
          />
        </div>
      )}

      {!isEdit && (
        <div className="rounded-lg border border-dashed border-teal-300 bg-teal-50 px-4 py-3 text-sm text-teal-800">
          A unique ID like <strong>SKU-00001</strong> will be generated
          automatically when you save.
        </div>
      )}

      {isEdit && !canApproveChanges && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Status and condition changes need admin approval. Other details save
          immediately, and the current status and condition stay in place until
          an admin approves the request.
        </div>
      )}

      {pendingChange && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Pending approval from {pendingChange.requestedByName}: status{" "}
          <strong>{pendingChange.requestedStatus}</strong>, condition{" "}
          <strong>{pendingChange.requestedCondition}</strong>.
          {canApproveChanges && (
            <>
              {" "}
              The form shows the current values, so saving other details
              won&apos;t approve this. Review it on the{" "}
              <Link href="/inventories/approvals" className="font-semibold underline">
                Approvals page
              </Link>
              .
            </>
          )}
        </div>
      )}

      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
          Item image
        </label>
        <div className="flex flex-col gap-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center">
          <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
            {shownImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={shownImage}
                alt="Inventory preview"
                className="h-full w-full object-cover"
              />
            ) : (
              <ImagePlus className="h-7 w-7 text-slate-300" />
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <input
              ref={fileRef}
              type="file"
              name="image"
              accept="image/png,image/jpeg,image/webp"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) {
                  setPreview(null);
                  return;
                }
                setRemoveImage(false);
                setPreview(URL.createObjectURL(file));
              }}
              className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-xl file:border-0 file:bg-teal-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-teal-800 hover:file:bg-teal-100"
            />
            <p className="text-xs text-slate-500">
              Optional. PNG, JPG, or WEBP · max 5MB
            </p>
            {(inventory?.imageUrl || preview) && (
              <button
                type="button"
                onClick={() => {
                  setPreview(null);
                  setRemoveImage(true);
                  if (fileRef.current) fileRef.current.value = "";
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-red-100 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove image
              </button>
            )}
          </div>
        </div>
        {removeImage && <input type="hidden" name="removeImage" value="1" />}
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
          Inventory Name *
        </label>
        <input
          name="name"
          required
          defaultValue={inventory?.name ?? ""}
          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none ring-teal-500 focus:ring-2"
          placeholder="e.g. Wireless Mouse"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
          Description
        </label>
        <textarea
          name="description"
          rows={3}
          defaultValue={inventory?.description ?? ""}
          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none ring-teal-500 focus:ring-2"
          placeholder="Optional description"
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Quantity *
          </label>
          <input
            type="number"
            name="quantity"
            min={0}
            required
            defaultValue={inventory?.quantity ?? 0}
            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none ring-teal-500 focus:ring-2"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Status *
          </label>
          <select
            name="status"
            required
            defaultValue={
              prefilledRequest?.requestedStatus ?? inventory?.status ?? "Active"
            }
            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none ring-teal-500 focus:ring-2"
          >
            {INVENTORY_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Condition *
          </label>
          <select
            name="condition"
            required
            defaultValue={
              prefilledRequest?.requestedCondition ??
              inventory?.condition ??
              "Good"
            }
            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none ring-teal-500 focus:ring-2"
          >
            {INVENTORY_CONDITIONS.map((condition) => (
              <option key={condition} value={condition}>
                {condition}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Department *
          </label>
          <select
            value={departmentMode === "new" ? "__new__" : selectedDepartment}
            onChange={(e) => {
              if (e.target.value === "__new__") {
                setDepartmentMode("new");
                setSelectedDepartment("__new__");
              } else {
                setDepartmentMode("existing");
                setSelectedDepartment(e.target.value);
              }
            }}
            required={departmentMode !== "new"}
            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none ring-teal-500 focus:ring-2"
          >
            <option value="">Select department</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
            {canManageCategories && (
              <option value="__new__">+ Add new department</option>
            )}
          </select>
          {departmentMode === "existing" && (
            <input type="hidden" name="departmentId" value={selectedDepartment} />
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Category
          </label>
          <select
            value={categoryMode === "new" ? "__new__" : selectedCategory}
            onChange={(e) => {
              if (e.target.value === "__new__") {
                setCategoryMode("new");
                setSelectedCategory("__new__");
              } else {
                setCategoryMode("existing");
                setSelectedCategory(e.target.value);
              }
            }}
            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none ring-teal-500 focus:ring-2"
          >
            <option value="">No category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
            {canManageCategories && (
              <option value="__new__">+ Add new category</option>
            )}
          </select>
          {categoryMode === "existing" && (
            <input type="hidden" name="categoryId" value={selectedCategory} />
          )}
        </div>
      </div>

      {departmentMode === "new" && canManageCategories && (
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            New Department Name *
          </label>
          <input
            name="newDepartmentName"
            required
            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none ring-teal-500 focus:ring-2"
            placeholder="Enter new department name"
          />
        </div>
      )}

      {categoryMode === "new" && canManageCategories && (
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            New Category Name *
          </label>
          <input
            name="newCategoryName"
            required
            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none ring-teal-500 focus:ring-2"
            placeholder="Enter new category name"
          />
        </div>
      )}

      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
          Note
        </label>
        <textarea
          name="note"
          rows={2}
          defaultValue={inventory?.note ?? ""}
          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none ring-teal-500 focus:ring-2"
          placeholder="Optional note"
        />
      </div>

      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-teal-700 disabled:opacity-60"
        >
          {pending ? "Saving..." : isEdit ? "Update Inventory" : "Add Inventory"}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
