"use server";

import { revalidatePath } from "next/cache";
import { db, isUniqueViolation, unwrap, unwrapCount } from "@/lib/supabase";
import { requirePermission } from "@/lib/permissions";
import { slugify } from "@/lib/slug";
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

async function nameOrSlugTaken(name: string, slug: string, exceptId?: string) {
  let byName = db().from(T.departments).select("id").ilike("Name", escapeLike(name)).limit(1);
  let bySlug = db().from(T.departments).select("id").eq("Slug", slug).limit(1);
  if (exceptId) {
    byName = byName.neq("id", exceptId);
    bySlug = bySlug.neq("id", exceptId);
  }
  const [a, b] = await Promise.all([byName, bySlug]);
  return unwrap<unknown[]>(a).length > 0 || unwrap<unknown[]>(b).length > 0;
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
    if (await nameOrSlugTaken(name, slug)) {
      return { error: "Department name already exists." };
    }
    const now = nowIso();
    unwrap(
      await db().from(T.departments).insert({
        Name: name,
        Slug: slug,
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
    if (await nameOrSlugTaken(name, slug, id)) {
      return { error: "Department name already exists." };
    }
    unwrap(
      await db()
        .from(T.departments)
        .update({ Name: name, Slug: slug, Description: description, updatedAt: nowIso() })
        .eq("id", id)
    );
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

export async function deleteDepartment(id: string) {
  await requirePermission("categories.manage");

  const count = unwrapCount(
    await db()
      .from(T.inventories)
      .select("id", { count: "exact", head: true })
      .eq("DepartmentId", id)
  );
  if (count > 0) {
    throw new Error("Move or delete items in this department first.");
  }

  unwrap(await db().from(T.departments).delete().eq("id", id));
  revalidateInventoryPaths();
}
