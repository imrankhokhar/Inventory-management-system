/**
 * Mapping between the app and the existing Supabase tables.
 *
 * The tables were created by hand with PascalCase names and mixed column
 * casing, so every table/column name the app uses lives here. Rows are mapped
 * into the camelCase shapes in db-types.ts (ids always become strings).
 *
 * The code deliberately avoids PostgREST embedded joins and database
 * functions, so it works whether or not foreign keys / RPCs exist.
 */
import type {
  CategoryRow,
  DepartmentRow,
  InventoryChangeRequestRow,
  InventoryRow,
  PermissionRow,
  RoleRow,
} from "@/lib/db-types";
import { parseSpecs, type EquipmentSpecs } from "@/lib/equipment";

export const T = {
  users: "User",
  roles: "Role",
  permissions: "Permissions",
  rolePermissions: "RolePermissions",
  categories: "Category",
  departments: "Department",
  inventories: "Inventory",
  changeRequests: "InventoryChangeRequest",
  skuSequence: "SkuSequence",
  appSettings: "AppSettings",
  apiKeys: "ApiKey",
  laptopEmployees: "LaptopEmployee",
  laptopSignoffs: "LaptopSignoff",
} as const;

export const nowIso = () => new Date().toISOString();

type Raw = Record<string, unknown>;

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const strOrNull = (v: unknown) =>
  v === null || v === undefined || v === "" ? null : String(v);
const time = (v: unknown) => (v ? String(v) : new Date(0).toISOString());

// ---------------------------------------------------------------------------
// User: id, Name, Email, RoleID, Active, Created_at, Updated_at
// ---------------------------------------------------------------------------
export const USER_COLUMNS = "id, Name, Email, RoleID, Active, Created_at, Updated_at";

export type AppUser = {
  id: string;
  name: string;
  email: string;
  roleId: string | null;
  active: boolean;
  createdAt: string;
};

export function toUser(r: Raw): AppUser {
  return {
    id: str(r.id),
    name: str(r.Name),
    email: str(r.Email),
    roleId: strOrNull(r.RoleID),
    active: r.Active !== false,
    createdAt: time(r.Created_at),
  };
}

// ---------------------------------------------------------------------------
// Role: id, Name, Description, created_at, updated_at
// ---------------------------------------------------------------------------
export const ROLE_COLUMNS = "id, Name, Description, created_at, updated_at";

export function toRole(r: Raw): RoleRow {
  return {
    id: str(r.id),
    name: str(r.Name),
    description: strOrNull(r.Description),
    createdAt: time(r.created_at),
    updatedAt: time(r.updated_at),
  };
}

// ---------------------------------------------------------------------------
// Permissions: id, Key, Name, Description, created_at
// ---------------------------------------------------------------------------
export const PERMISSION_COLUMNS = "id, Key, Name, Description, created_at";

export function toPermission(r: Raw): PermissionRow {
  return {
    id: str(r.id),
    key: str(r.Key),
    name: str(r.Name),
    description: strOrNull(r.Description),
    createdAt: time(r.created_at),
  };
}

// ---------------------------------------------------------------------------
// Category: id, Name, Description, CreatedAt, UpdatedAt
// ---------------------------------------------------------------------------
export const CATEGORY_COLUMNS = "id, Name, Description, CreatedAt, UpdatedAt";

export function toCategory(r: Raw): CategoryRow {
  return {
    id: str(r.id),
    name: str(r.Name),
    description: strOrNull(r.Description),
    createdAt: time(r.CreatedAt),
    updatedAt: time(r.UpdatedAt),
  };
}

// ---------------------------------------------------------------------------
// Department: id, Name, Slug, Description, createdAt, updatedAt
// ---------------------------------------------------------------------------
export const DEPARTMENT_COLUMNS = "id, Name, Slug, Description, createdAt, updatedAt";

export function toDepartment(r: Raw): DepartmentRow {
  return {
    id: str(r.id),
    name: str(r.Name),
    slug: str(r.Slug),
    description: strOrNull(r.Description),
    createdAt: time(r.createdAt),
    updatedAt: time(r.updatedAt),
  };
}

// ---------------------------------------------------------------------------
// Inventory: id, Sku, Name, Description, Quantity, Note, Status, Condition,
// ImageUrl, CategoryId, DepartmentId, CreatedbyID, UpdatedbyId, created_at, UpdatedAt,
// Specs (jsonb)
// ---------------------------------------------------------------------------
// "*" still works before the Specs column has been added.
export const INVENTORY_COLUMNS = "*";

export const INVENTORY_CREATED_AT = "created_at";

export function toInventory(r: Raw): InventoryRow {
  return {
    id: str(r.id),
    sku: str(r.Sku),
    name: str(r.Name),
    description: strOrNull(r.Description),
    quantity: Number(r.Quantity ?? 0) || 0,
    note: strOrNull(r.Note),
    status: str(r.Status) || "Active",
    condition: str(r.Condition) || "Good",
    specs: parseSpecs(r.Specs),
    imageUrl: strOrNull(r.ImageUrl),
    categoryId: strOrNull(r.CategoryId),
    departmentId: strOrNull(r.DepartmentId),
    createdById: strOrNull(r.CreatedbyID),
    updatedById: strOrNull(r.UpdatedbyId),
    createdAt: time(r.created_at),
    updatedAt: time(r.UpdatedAt),
  };
}

/** App-side inventory fields -> table columns (only keys that are present). */
export function inventoryToDb(v: {
  sku?: string;
  name?: string;
  description?: string | null;
  quantity?: number;
  note?: string | null;
  status?: string;
  condition?: string;
  specs?: EquipmentSpecs | null;
  imageUrl?: string | null;
  categoryId?: string | null;
  departmentId?: string | null;
  createdById?: string | null;
  updatedById?: string | null;
}) {
  const out: Raw = {};
  if (v.sku !== undefined) out.Sku = v.sku;
  if (v.name !== undefined) out.Name = v.name;
  if (v.description !== undefined) out.Description = v.description;
  if (v.quantity !== undefined) out.Quantity = v.quantity;
  if (v.note !== undefined) out.Note = v.note;
  if (v.status !== undefined) out.Status = v.status;
  if (v.condition !== undefined) out.Condition = v.condition;
  if (v.specs !== undefined) out.Specs = v.specs;
  if (v.imageUrl !== undefined) out.ImageUrl = v.imageUrl;
  if (v.categoryId !== undefined) out.CategoryId = v.categoryId;
  if (v.departmentId !== undefined) out.DepartmentId = v.departmentId;
  if (v.createdById !== undefined) out.CreatedbyID = v.createdById;
  if (v.updatedById !== undefined) out.UpdatedbyId = v.updatedById;
  out.UpdatedAt = nowIso();
  return out;
}

// ---------------------------------------------------------------------------
// InventoryChangeRequest: id, InventoryId, RequestbyId, ReviewbyId,
// CurrentStatus, RequestedStatus, CurrentCondition, RequestedCondition,
// ReviewStatus, ReviewNote, ReviewedAt, created_at
// ---------------------------------------------------------------------------
export const CHANGE_REQUEST_COLUMNS =
  "id, InventoryId, RequestbyId, ReviewbyId, CurrentStatus, RequestedStatus, CurrentCondition, RequestedCondition, ReviewStatus, ReviewNote, ReviewedAt, created_at";

export function toChangeRequest(r: Raw): InventoryChangeRequestRow {
  return {
    id: str(r.id),
    inventoryId: str(r.InventoryId),
    requestedById: str(r.RequestbyId),
    reviewedById: strOrNull(r.ReviewbyId),
    currentStatus: str(r.CurrentStatus),
    requestedStatus: str(r.RequestedStatus),
    currentCondition: str(r.CurrentCondition),
    requestedCondition: str(r.RequestedCondition),
    reviewStatus: str(r.ReviewStatus) || "pending",
    reviewNote: strOrNull(r.ReviewNote),
    createdAt: time(r.created_at),
    reviewedAt: strOrNull(r.ReviewedAt),
  };
}

/** Escapes LIKE wildcards so ilike() does an exact, case-insensitive match. */
export function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/** Distinct, non-empty ids from a list. */
export function uniqueIds(values: (string | null | undefined)[]) {
  return [...new Set(values.filter((v): v is string => Boolean(v)))];
}
