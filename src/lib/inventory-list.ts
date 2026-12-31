// Server-only: finds inventory items, for the list page and for AI models.
import { isLaptop } from "@/lib/assigned-employee";
import { searchableEmployees } from "@/lib/laptop-employees";
import { searchableSignoffs } from "@/lib/laptop-signoffs";
import { db, unwrap } from "@/lib/supabase";
import type { InventoryRow } from "@/lib/db-types";
import { inventoryMatcher } from "@/lib/inventory-search";
import { INVENTORY_COLUMNS, INVENTORY_CREATED_AT, T, toInventory } from "@/lib/tables";

export type InventoryFilter = {
  departmentId?: string;
  categoryId?: string;
  status?: string;
  condition?: string;
  stock?: string;
};

/** Supabase returns at most 1,000 rows per request. */
const SEARCH_BATCH = 1000;

/** Items at or below this quantity count as low stock. */
export const LOW_STOCK = 5;

export function inventoryQuery(
  filter: InventoryFilter,
  columns: string,
  options?: { count?: "exact"; head?: boolean }
) {
  let query = db().from(T.inventories).select(columns, options);
  if (filter.departmentId) query = query.eq("DepartmentId", filter.departmentId);
  if (filter.categoryId) query = query.eq("CategoryId", filter.categoryId);
  if (filter.status) query = query.eq("Status", filter.status);
  if (filter.condition) query = query.eq("Condition", filter.condition);
  if (filter.stock === "low") query = query.lte("Quantity", LOW_STOCK);
  if (filter.stock === "ok") query = query.gt("Quantity", LOW_STOCK);
  return query;
}

// SKU ascending (SKU-00001, SKU-00002, ...). SKUs are zero-padded, so
// text order matches number order. created_at and id break any ties.
export async function loadInventory(filter: InventoryFilter, start: number, count: number) {
  return unwrap<Record<string, unknown>[]>(
    await inventoryQuery(filter, INVENTORY_COLUMNS)
      .order("Sku", { ascending: true })
      .order(INVENTORY_CREATED_AT, { ascending: true })
      .order("id", { ascending: true })
      .range(start, start + count - 1)
  ).map(toInventory);
}

/** Every item that passes the filters and matches the search words. */
export async function searchInventory(
  filter: InventoryFilter,
  search: string,
  categoryNames: Map<string, string>,
  departmentNames: Map<string, string>
) {
  const matches = inventoryMatcher(search);
  const [employees, signoffs] = await Promise.all([searchableEmployees(), searchableSignoffs()]);
  const found: InventoryRow[] = [];
  for (let start = 0; ; start += SEARCH_BATCH) {
    const rows = await loadInventory(filter, start, SEARCH_BATCH);
    for (const item of rows) {
      const category = categoryNames.get(item.categoryId ?? "");
      const department = departmentNames.get(item.departmentId ?? "");
      const laptop = isLaptop(item.specs?.type, category ?? "");
      const employee = laptop ? employees.get(item.id) : undefined;
      const signoffWords = laptop ? signoffs.get(item.id) : undefined;
      if (matches(item, category, department, employee, signoffWords)) found.push(item);
    }
    if (rows.length < SEARCH_BATCH) return found;
  }
}
