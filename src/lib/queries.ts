import { db, unwrap } from "@/lib/supabase";
import {
  CATEGORY_COLUMNS,
  CHANGE_REQUEST_COLUMNS,
  DEPARTMENT_COLUMNS,
  INVENTORY_COLUMNS,
  T,
  toCategory,
  toChangeRequest,
  toDepartment,
  toInventory,
  uniqueIds,
} from "@/lib/tables";

type Raw = Record<string, unknown>;

export async function listCategories() {
  const rows = unwrap<Raw[]>(
    await db().from(T.categories).select(CATEGORY_COLUMNS).order("Name")
  );
  return rows.map(toCategory);
}

export async function listDepartments() {
  const rows = unwrap<Raw[]>(
    await db().from(T.departments).select(DEPARTMENT_COLUMNS).order("Name")
  );
  return rows.map(toDepartment);
}

export async function getInventoryById(id: string) {
  const rows = unwrap<Raw[]>(
    await db().from(T.inventories).select(INVENTORY_COLUMNS).eq("id", id).limit(1)
  );
  return rows[0] ? toInventory(rows[0]) : null;
}

export async function getDepartmentSlug(id: string) {
  const rows = unwrap<Raw[]>(
    await db().from(T.departments).select("Slug").eq("id", id).limit(1)
  );
  return rows[0]?.Slug ? String(rows[0].Slug) : null;
}

/** `base`, or `base-2`, `base-3`, ... if another department already uses it. */
export async function uniqueDepartmentSlug(base: string) {
  const rows = unwrap<Raw[]>(await db().from(T.departments).select("Slug"));
  const taken = new Set(rows.map((row) => String(row.Slug ?? "")));
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

/** Map of id -> Name for the given ids in a table with a "Name" column. */
export async function namesByIds(table: string, ids: (string | null | undefined)[]) {
  const unique = uniqueIds(ids);
  const map = new Map<string, string>();
  if (unique.length === 0) return map;

  const rows = unwrap<Raw[]>(await db().from(table).select("id, Name").in("id", unique));
  for (const row of rows) map.set(String(row.id), String(row.Name ?? ""));
  return map;
}

/** Pending change requests for the given inventory ids (newest first). */
export async function pendingRequestsFor(inventoryIds: string[]) {
  if (inventoryIds.length === 0) return [];
  const rows = unwrap<Raw[]>(
    await db()
      .from(T.changeRequests)
      .select(CHANGE_REQUEST_COLUMNS)
      .in("InventoryId", inventoryIds)
      .eq("ReviewStatus", "pending")
      .order("created_at", { ascending: false })
  );
  return rows.map(toChangeRequest);
}

export async function getChangeRequest(id: string) {
  const rows = unwrap<Raw[]>(
    await db().from(T.changeRequests).select(CHANGE_REQUEST_COLUMNS).eq("id", id).limit(1)
  );
  return rows[0] ? toChangeRequest(rows[0]) : null;
}

/** Counts how many rows reference each id in `column` (e.g. items per category). */
export async function countBy(table: string, column: string) {
  const rows = unwrap<Raw[]>(await db().from(table).select(column));
  const counts = new Map<string, number>();
  for (const row of rows) {
    const key = row[column];
    if (key === null || key === undefined) continue;
    counts.set(String(key), (counts.get(String(key)) ?? 0) + 1);
  }
  return counts;
}
