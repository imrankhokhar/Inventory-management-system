"use server";

import { revalidatePath } from "next/cache";
import { db, isUniqueViolation, unwrap } from "@/lib/supabase";
import { requirePermission } from "@/lib/permissions";
import { T, escapeLike, nowIso } from "@/lib/tables";

export type CategoryFormState = {
  error?: string;
  success?: boolean;
};

function revalidateCategoryPaths() {
  revalidatePath("/settings");
  revalidatePath("/settings/categories");
  revalidatePath("/inventories");
  revalidatePath("/inventories/kitchen");
}

async function nameTaken(name: string, exceptId?: string) {
  let query = db().from(T.categories).select("id").ilike("Name", escapeLike(name)).limit(1);
  if (exceptId) query = query.neq("id", exceptId);
  const rows = unwrap<{ id: unknown }[]>(await query);
  return rows.length > 0;
}

export async function createCategory(
  _prev: CategoryFormState,
  formData: FormData
): Promise<CategoryFormState> {
  await requirePermission("categories.manage");

  const name = formData.get("name")?.toString().trim() ?? "";
  const description = formData.get("description")?.toString().trim() || null;

  if (!name) {
    return { error: "Category name is required." };
  }

  try {
    if (await nameTaken(name)) {
      return { error: "Category name already exists." };
    }
    const now = nowIso();
    unwrap(
      await db().from(T.categories).insert({
        Name: name,
        Description: description,
        CreatedAt: now,
        UpdatedAt: now,
      })
    );
    revalidateCategoryPaths();
    return { success: true };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: "Category name already exists." };
    }
    console.error(error);
    return { error: error instanceof Error ? error.message : "Failed to create category." };
  }
}

export async function updateCategory(
  id: string,
  _prev: CategoryFormState,
  formData: FormData
): Promise<CategoryFormState> {
  await requirePermission("categories.manage");

  const name = formData.get("name")?.toString().trim() ?? "";
  const description = formData.get("description")?.toString().trim() || null;

  if (!name) {
    return { error: "Category name is required." };
  }

  try {
    if (await nameTaken(name, id)) {
      return { error: "Category name already exists." };
    }
    unwrap(
      await db()
        .from(T.categories)
        .update({ Name: name, Description: description, UpdatedAt: nowIso() })
        .eq("id", id)
    );
    revalidateCategoryPaths();
    return { success: true };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: "Category name already exists." };
    }
    console.error(error);
    return { error: error instanceof Error ? error.message : "Failed to update category." };
  }
}

export async function deleteCategory(id: string) {
  await requirePermission("categories.manage");
  // Unlink items first (works even without an ON DELETE SET NULL foreign key).
  unwrap(
    await db()
      .from(T.inventories)
      .update({ CategoryId: null, UpdatedAt: nowIso() })
      .eq("CategoryId", id)
  );
  unwrap(await db().from(T.categories).delete().eq("id", id));
  revalidateCategoryPaths();
}
