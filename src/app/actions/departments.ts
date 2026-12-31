"use server";

import { revalidatePath } from "next/cache";
import { db, isUniqueViolation, unwrap, unwrapCount } from "@/lib/supabase";
import { requirePermission } from "@/lib/permissions";
import { uniqueDepartmentSlug } from "@/lib/queries";
import { KITCHEN_SLUG, slugify } from "@/lib/slug";
import { T, escapeLike, nowIso } from "@/lib/tables";

export type DepartmentFormState = {
  error?: string;
  success?: boolean;
};

function revalidateInventoryPaths() {
  revalidatePath("/settings");
  revalidatePath("/settings/departments");
  revalidatePath("/inventories");
  revalidatePath("/inventories/kitchen");
  revalidatePath("/dashboard");
}

async function nameTaken(name: string, exceptId?: string) {
  let query = db().from(T.departments).select("id").ilike("Name", escapeLike(name)).limit(1);
  if (exceptId) query = query.neq("id", exceptId);
  return unwrap<unknown[]>(await query).length > 0;
}

export async function createDepartment(
  _prev: DepartmentFormState,
  formData: FormData
): Promise<DepartmentFormState> {
  await requirePermission("categories.manage");

  const name = formData.get("name")?.toString().trim() ?? "";
  const description = formData.get("description")?.toString().trim() || null;
  const slug = slugify(name);

  if (!name || !slug) {
    return { error: "Department name is required." };
  }

  try {
    if (await nameTaken(name)) {
      return { error: "Department name already exists." };
    }
    const now = nowIso();
    unwrap(
      await db().from(T.departments).insert({
        Name: name,
        Slug: await uniqueDepartmentSlug(slug),
        Description: description,
        createdAt: now,
        updatedAt: now,
      })
    );
    revalidateInventoryPaths();
    return { success: true };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: "Department name already exists." };
    }
    console.error(error);
    return { error: error instanceof Error ? error.message : "Failed to create department." };
  }
}

export async function updateDepartment(
  id: string,
  _prev: DepartmentFormState,
  formData: FormData
): Promise<DepartmentFormState> {
  await requirePermission("categories.manage");

  const name = formData.get("name")?.toString().trim() ?? "";
  const description = formData.get("description")?.toString().trim() || null;
  const slug = slugify(name);

  if (!name || !slug) {
    return { error: "Department name is required." };
  }

  try {
    if (await nameTaken(name, id)) {
      return { error: "Department name already exists." };
    }
    // The slug stays the same on rename, because the Kitchen page finds its
    // department by slug. Exception: naming a department "Kitchen" when none
    // has the kitchen slug makes it the kitchen department.
    const fields: Record<string, unknown> = {
      Name: name,
      Description: description,
      updatedAt: nowIso(),
    };
    if (slug === KITCHEN_SLUG && (await uniqueDepartmentSlug(slug)) === slug) {
      fields.Slug = slug;
    }
    unwrap(await db().from(T.departments).update(fields).eq("id", id));
    revalidateInventoryPaths();
    return { success: true };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: "Department name already exists." };
    }
    console.error(error);
    return { error: error instanceof Error ? error.message : "Failed to update department." };
  }
}

/** Returns errors instead of throwing, because production hides thrown messages. */
export async function deleteDepartment(id: string): Promise<{ error?: string }> {
  await requirePermission("categories.manage");

  const count = unwrapCount(
    await db()
      .from(T.inventories)
      .select("id", { count: "exact", head: true })
      .eq("DepartmentId", id)
  );
  if (count > 0) {
    return { error: "Move or delete items in this department first." };
  }

  unwrap(await db().from(T.departments).delete().eq("id", id));
  revalidateInventoryPaths();
  return {};
}
