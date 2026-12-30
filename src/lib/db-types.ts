import type { EquipmentSpecs } from "@/lib/equipment";

// Row shapes returned by Supabase. Column names match supabase/schema.sql.
// Timestamps arrive as ISO strings.

export type RoleRow = {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PermissionRow = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  createdAt: string;
};

export type UserRow = {
  id: string;
  name: string;
  email: string;
  password: string;
  roleId: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CategoryRow = {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
};

export type DepartmentRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
};

export type InventoryRow = {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  quantity: number;
  note: string | null;
  status: string;
  condition: string;
  specs: EquipmentSpecs | null;
  imageUrl: string | null;
  categoryId: string | null;
  departmentId: string | null;
  createdById: string | null;
  updatedById: string | null;
  createdAt: string;
  updatedAt: string;
};

export type InventoryChangeRequestRow = {
  id: string;
  inventoryId: string;
  requestedById: string;
  reviewedById: string | null;
  currentStatus: string;
  requestedStatus: string;
  currentCondition: string;
  requestedCondition: string;
  reviewStatus: string;
  reviewNote: string | null;
  createdAt: string;
  reviewedAt: string | null;
};

export type AppSettingsRow = {
  id: number;
  appName: string;
  logoUrl: string | null;
  colorScheme: string;
  updatedAt: string;
};
