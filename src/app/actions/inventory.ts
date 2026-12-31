"use server";

import { revalidatePath } from "next/cache";
import { DbError, db, unwrap } from "@/lib/supabase";
import { parseSpecs } from "@/lib/equipment";
import { T, escapeLike, inventoryToDb, nowIso } from "@/lib/tables";
import {
  getChangeRequest,
  getDepartmentSlug,
  getInventoryById,
  pendingRequestsFor,
  uniqueDepartmentSlug,
} from "@/lib/queries";
import { generateNextSku } from "@/lib/sku";
import { EMPLOYEE_PRIVATE, type AssignedEmployee } from "@/lib/assigned-employee";
import { employeesFor, prepareEmployee } from "@/lib/laptop-employees";
import { prepareSignoffs, signoffsFor } from "@/lib/laptop-signoffs";
import type { Signoffs } from "@/lib/signoff";
import { requirePermission, hasPermission } from "@/lib/permissions";
import {
  isInventoryCondition,
  isInventoryStatus,
  requestedOutcome,
} from "@/lib/inventory-meta";
import { KITCHEN_SLUG, slugify } from "@/lib/slug";
import {
  deleteInventoryImage,
  getInventoryImageFile,
  saveInventoryImage,
  validateInventoryImage,
} from "@/lib/inventory-image";

export type InventoryFormState = {
  error?: string;
  success?: boolean;
  redirectTo?: string;
  message?: string;
  /** SKU of a newly created item. */
  sku?: string;
};

function revalidateInventoryViews(id?: string) {
  revalidatePath("/inventories");
  revalidatePath("/inventories/kitchen");
  revalidatePath("/inventories/approvals");
  revalidatePath("/dashboard");
  revalidatePath("/settings");
  if (id) revalidatePath(`/inventories/${id}/edit`);
}

async function closePendingChangeRequests(
  inventoryId: string,
  reviewStatus: "cancelled" | "approved",
  reviewedById: string,
  reviewNote: string
) {
  unwrap(
    await db()
      .from(T.changeRequests)
      .update({
        ReviewStatus: reviewStatus,
        ReviewbyId: reviewedById,
        ReviewedAt: nowIso(),
        ReviewNote: reviewNote,
      })
      .eq("InventoryId", inventoryId)
      .eq("ReviewStatus", "pending")
  );
}

async function findIdByName(table: string, name: string) {
  const rows = unwrap<{ id: unknown }[]>(
    await db().from(table).select("id").ilike("Name", escapeLike(name)).limit(1)
  );
  return rows[0] ? String(rows[0].id) : null;
}

async function resolveDepartmentId(
  departmentId: string | null,
  newDepartmentName?: string
) {
  if (newDepartmentName) {
    await requirePermission("categories.manage");
    const slug = slugify(newDepartmentName);
    if (!slug) {
      throw new Error("Enter a valid department name.");
    }

    const existing = await findIdByName(T.departments, newDepartmentName);
    if (existing) return existing;

    const now = nowIso();
    const created = unwrap<{ id: unknown }[]>(
      await db()
        .from(T.departments)
        .insert({
          Name: newDepartmentName,
          Slug: await uniqueDepartmentSlug(slug),
          createdAt: now,
          updatedAt: now,
        })
        .select("id")
    );
    return String(created[0].id);
  }

  if (!departmentId || departmentId === "__new__") {
    return null;
  }

  return departmentId;
}

async function resolveCategoryId(
  categoryId: string | null,
  newCategoryName?: string
) {
  if (newCategoryName) {
    await requirePermission("categories.manage");

    const existing = await findIdByName(T.categories, newCategoryName);
    if (existing) return existing;

    const now = nowIso();
    const created = unwrap<{ id: unknown }[]>(
      await db()
        .from(T.categories)
        .insert({ Name: newCategoryName, CreatedAt: now, UpdatedAt: now })
        .select("id")
    );
    return String(created[0].id);
  }

  if (categoryId === "__new__") {
    throw new Error("Enter a name for the new category.");
  }

  return categoryId || null;
}

function readInventoryForm(formData: FormData) {
  return {
    name: formData.get("name")?.toString().trim() ?? "",
    description: formData.get("description")?.toString().trim() || null,
    note: formData.get("note")?.toString().trim() || null,
    quantity: Number(formData.get("quantity") ?? 0),
    categoryId: formData.get("categoryId")?.toString() || null,
    newCategoryName: formData.get("newCategoryName")?.toString().trim(),
    departmentId: formData.get("departmentId")?.toString() || null,
    newDepartmentName: formData.get("newDepartmentName")?.toString().trim(),
    status: formData.get("status")?.toString().trim() ?? "Active",
    condition: formData.get("condition")?.toString().trim() ?? "Good",
    specs: parseSpecs(formData.get("specs")),
  };
}

function validateInventoryForm(form: ReturnType<typeof readInventoryForm>) {
  if (!form.name) return "Inventory name is required.";
  if (Number.isNaN(form.quantity) || form.quantity < 0) {
    return "Quantity must be a non-negative number.";
  }
  if (!isInventoryStatus(form.status)) return "Please select a valid status.";
  if (!isInventoryCondition(form.condition)) return "Please select a valid condition.";
  return null;
}

function friendlyError(error: unknown, fallback: string) {
  if (
    error instanceof DbError &&
    (error.code === "PGRST204" || error.code === "42703") &&
    error.message.includes("Specs")
  ) {
    return 'Not saved: the "Inventory" table in Supabase needs a jsonb column named "Specs" for equipment details.';
  }
  if (error instanceof Error && /Body exceeded/i.test(error.message)) {
    return "Inventory image is too large. Please use an image under 5MB.";
  }
  return error instanceof Error ? error.message : fallback;
}

export async function createInventory(
  _prev: InventoryFormState,
  formData: FormData
): Promise<InventoryFormState> {
  const session = await requirePermission("inventory.create");
  const form = readInventoryForm(formData);

  const validationError = validateInventoryForm(form);
  if (validationError) return { error: validationError };

  const imageFile = getInventoryImageFile(formData);
  if (imageFile) {
    const imageError = validateInventoryImage(imageFile);
    if (imageError) return { error: imageError };
  }

  let imageUrl: string | null = null;

  try {
    const editor = {
      type: form.specs?.type,
      permissions: session.user.permissions,
      userId: session.user.id,
    };
    const employee = await prepareEmployee(formData, editor);
    if (employee.error) return { error: employee.error };
    const signoffs = await prepareSignoffs(formData, editor);
    if (signoffs.error) return { error: signoffs.error };

    const resolvedCategoryId = await resolveCategoryId(form.categoryId, form.newCategoryName);
    const resolvedDepartmentId = await resolveDepartmentId(
      form.departmentId,
      form.newDepartmentName
    );

    if (!resolvedDepartmentId) {
      return { error: "Please select a department." };
    }

    const sku = await generateNextSku();
    const departmentSlug = await getDepartmentSlug(resolvedDepartmentId);

    if (imageFile) {
      imageUrl = await saveInventoryImage(imageFile, sku);
    }

    const created = unwrap<{ id: unknown }[]>(
      await db()
        .from(T.inventories)
        .insert({
          ...inventoryToDb({
            sku,
            name: form.name,
            description: form.description,
            quantity: form.quantity,
            note: form.note,
            status: form.status,
            condition: form.condition,
            specs: form.specs ?? undefined,
            imageUrl,
            categoryId: resolvedCategoryId,
            departmentId: resolvedDepartmentId,
            createdById: session.user.id,
            updatedById: session.user.id,
          }),
          created_at: nowIso(),
        })
        .select("id")
    );

    if (employee.save || signoffs.save) {
      const id = String(created[0].id);
      try {
        await employee.save?.(id);
        await signoffs.save?.(id);
      } catch (error) {
        // Don't keep half a record, or trying again would add the item twice.
        await db().from(T.inventories).delete().eq("id", id);
        throw error;
      }
    }

    revalidateInventoryViews();
    return {
      success: true,
      sku,
      redirectTo: departmentSlug === KITCHEN_SLUG ? "/inventories/kitchen" : "/inventories",
    };
  } catch (error) {
    console.error(error);
    await deleteInventoryImage(imageUrl);
    return { error: friendlyError(error, "Failed to create inventory item.") };
  }
}

export async function updateInventory(
  id: string,
  _prev: InventoryFormState,
  formData: FormData
): Promise<InventoryFormState> {
  const session = await requirePermission("inventory.edit");
  const form = readInventoryForm(formData);

  const validationError = validateInventoryForm(form);
  if (validationError) return { error: validationError };

  const imageFile = getInventoryImageFile(formData);
  if (imageFile) {
    const imageError = validateInventoryImage(imageFile);
    if (imageError) return { error: imageError };
  }

  const removeImage = formData.get("removeImage")?.toString() === "1";
  let nextImageUrl: string | null | undefined;
  let existingImageUrl: string | null = null;

  try {
    const editor = {
      type: form.specs?.type,
      permissions: session.user.permissions,
      userId: session.user.id,
    };
    const employee = await prepareEmployee(formData, editor);
    if (employee.error) return { error: employee.error };
    const signoffs = await prepareSignoffs(formData, editor);
    if (signoffs.error) return { error: signoffs.error };

    const resolvedCategoryId = await resolveCategoryId(form.categoryId, form.newCategoryName);
    const resolvedDepartmentId = await resolveDepartmentId(
      form.departmentId,
      form.newDepartmentName
    );

    if (!resolvedDepartmentId) {
      return { error: "Please select a department." };
    }

    const existing = await getInventoryById(id);
    if (!existing) {
      return { error: "Inventory item not found." };
    }
    existingImageUrl = existing.imageUrl;

    const departmentSlug = await getDepartmentSlug(resolvedDepartmentId);

    nextImageUrl = existing.imageUrl;
    if (imageFile) {
      nextImageUrl = await saveInventoryImage(imageFile, existing.sku);
    } else if (removeImage) {
      nextImageUrl = null;
    }

    const canApprove = hasPermission(session.user.permissions, "inventory.approve");
    const statusChanged = form.status !== existing.status;
    const conditionChanged = form.condition !== existing.condition;
    const needsApproval = !canApprove && (statusChanged || conditionChanged);

    await employee.save?.(id);
    await signoffs.save?.(id);

    unwrap(
      await db()
        .from(T.inventories)
        .update(
          inventoryToDb({
            name: form.name,
            description: form.description,
            quantity: form.quantity,
            note: form.note,
            status: needsApproval ? existing.status : form.status,
            condition: needsApproval ? existing.condition : form.condition,
            // Only sent when there is something to save or clear.
            specs: form.specs ?? (existing.specs ? null : undefined),
            imageUrl: nextImageUrl,
            categoryId: resolvedCategoryId,
            departmentId: resolvedDepartmentId,
            updatedById: session.user.id,
          })
        )
        .eq("id", id)
    );

    if (existing.imageUrl && existing.imageUrl !== nextImageUrl) {
      await deleteInventoryImage(existing.imageUrl);
    }

    if (needsApproval) {
      const [pendingRequest] = await pendingRequestsFor([id]);

      const requestData = {
        RequestbyId: session.user.id,
        CurrentStatus: existing.status,
        RequestedStatus: form.status,
        CurrentCondition: existing.condition,
        RequestedCondition: form.condition,
      };

      if (pendingRequest) {
        unwrap(
          await db()
            .from(T.changeRequests)
            .update(requestData)
            .eq("id", pendingRequest.id)
        );
      } else {
        unwrap(
          await db()
            .from(T.changeRequests)
            .insert({
              InventoryId: id,
              ...requestData,
              ReviewStatus: "pending",
              created_at: nowIso(),
            })
        );
      }
    } else if (!canApprove && !statusChanged && !conditionChanged) {
      await closePendingChangeRequests(
        id,
        "cancelled",
        session.user.id,
        "Requester kept the current status and condition."
      );
    } else if (canApprove && (statusChanged || conditionChanged)) {
      // Close the request only if this edit did what it asked for. Otherwise it
      // stays pending, to be approved or rejected on the Approvals page.
      const [request] = await pendingRequestsFor([id]);
      const outcome = request && requestedOutcome(request, form);
      if (outcome?.status === form.status && outcome.condition === form.condition) {
        await closePendingChangeRequests(
          id,
          "approved",
          session.user.id,
          "Applied directly by an approver."
        );
      }
    }

    revalidateInventoryViews(id);
    const listPath = departmentSlug === KITCHEN_SLUG ? "/inventories/kitchen" : "/inventories";
    return {
      success: true,
      message: needsApproval
        ? "Other details were saved. Status and condition changes are waiting for admin approval."
        : undefined,
      redirectTo: needsApproval ? `${listPath}?pending=1` : listPath,
    };
  } catch (error) {
    console.error(error);
    // Remove a newly uploaded image if it never got saved on the item.
    if (nextImageUrl && nextImageUrl !== existingImageUrl) {
      const current = await getInventoryById(id).catch(() => null);
      if (current?.imageUrl !== nextImageUrl) {
        await deleteInventoryImage(nextImageUrl);
      }
    }
    return { error: friendlyError(error, "Failed to update inventory item.") };
  }
}

/** The full private details of one laptop's employee, for the "Show" button. */
export async function showEmployeeDetails(
  inventoryId: string
): Promise<{ error?: string; employee?: AssignedEmployee }> {
  const { user } = await requirePermission("inventory.view");
  if (!hasPermission(user.permissions, EMPLOYEE_PRIVATE)) {
    return { error: "You don't have permission to see this." };
  }
  try {
    const employee = (await employeesFor([String(inventoryId)], user.permissions)).get(inventoryId);
    return employee ? { employee } : { error: "This laptop is no longer assigned." };
  } catch (error) {
    console.error(error);
    return { error: "Could not load the details. Please try again." };
  }
}

/** The CNIC numbers and signatures on one laptop's sign-offs, for the "Show" button. */
export async function showSignoffDetails(
  inventoryId: string
): Promise<{ error?: string; signoffs?: Signoffs }> {
  const { user } = await requirePermission("inventory.view");
  if (!hasPermission(user.permissions, EMPLOYEE_PRIVATE)) {
    return { error: "You don't have permission to see this." };
  }
  try {
    const id = String(inventoryId);
    return { signoffs: (await signoffsFor([id], user.permissions, true)).get(id) ?? {} };
  } catch (error) {
    console.error(error);
    return { error: "Could not load the details. Please try again." };
  }
}

export async function approveInventoryChange(requestId: string) {
  const session = await requirePermission("inventory.approve");
  const request = await getChangeRequest(requestId);

  if (!request || request.reviewStatus !== "pending") {
    return;
  }

  if (
    !isInventoryStatus(request.requestedStatus) ||
    !isInventoryCondition(request.requestedCondition)
  ) {
    return;
  }

  const item = await getInventoryById(request.inventoryId);
  if (!item) return;

  unwrap(
    await db()
      .from(T.inventories)
      .update(
        inventoryToDb({
          ...requestedOutcome(request, item),
          updatedById: session.user.id,
        })
      )
      .eq("id", request.inventoryId)
  );

  unwrap(
    await db()
      .from(T.changeRequests)
      .update({
        ReviewStatus: "approved",
        ReviewbyId: session.user.id,
        ReviewedAt: nowIso(),
      })
      .eq("id", request.id)
  );

  revalidateInventoryViews(request.inventoryId);
}

export async function rejectInventoryChange(requestId: string) {
  const session = await requirePermission("inventory.approve");
  const request = await getChangeRequest(requestId);

  if (!request || request.reviewStatus !== "pending") {
    return;
  }

  unwrap(
    await db()
      .from(T.changeRequests)
      .update({
        ReviewStatus: "rejected",
        ReviewbyId: session.user.id,
        ReviewedAt: nowIso(),
      })
      .eq("id", request.id)
  );

  revalidateInventoryViews(request.inventoryId);
}

export async function deleteInventory(id: string) {
  await requirePermission("inventory.delete");
  const existing = await getInventoryById(id);

  // Remove change requests first (works even without ON DELETE CASCADE).
  unwrap(await db().from(T.changeRequests).delete().eq("InventoryId", id));
  unwrap(await db().from(T.inventories).delete().eq("id", id));

  await deleteInventoryImage(existing?.imageUrl);
  revalidateInventoryViews();
}
