// Server-only: what a role allows.
import { cache } from "react";
import { db, unwrap } from "@/lib/supabase";
import { ALL_PERMISSION_KEYS } from "@/lib/permission-keys";
import { T, USER_COLUMNS, toUser } from "@/lib/tables";

type Raw = Record<string, unknown>;

/** A role with this name always has every permission. */
export function isAdminRoleName(name: string) {
  return name.trim().toLowerCase() === "admin";
}

export async function loadRoleAndPermissions(
  roleId: string | number | null | undefined
): Promise<{ roleName: string; permissions: string[] }> {
  if (roleId === null || roleId === undefined || roleId === "") {
    return { roleName: "No role", permissions: [] };
  }

  const roles = unwrap<Raw[]>(
    await db().from(T.roles).select("id, Name").eq("id", roleId).limit(1)
  );
  if (!roles[0]) return { roleName: "No role", permissions: [] };

  const roleName = String(roles[0].Name ?? "No role");
  if (isAdminRoleName(roleName)) {
    return { roleName, permissions: [...ALL_PERMISSION_KEYS] };
  }

  const links = unwrap<Raw[]>(
    await db().from(T.rolePermissions).select("PermissionId").eq("RoleId", roleId)
  );
  return {
    roleName,
    permissions: await permissionKeysByIds(links.map((row) => String(row.PermissionId))),
  };
}

export async function permissionKeysByIds(ids: string[]): Promise<string[]> {
  if (ids.length === 0) return [];
  const rows = unwrap<Raw[]>(await db().from(T.permissions).select("Key").in("id", ids));
  return rows.map((row) => row.Key).filter((key): key is string => Boolean(key));
}

/**
 * Current name, email, role and permissions of a signed-in user, or null if
 * the account was deleted or deactivated. Cached per page render.
 */
export const loadCurrentAccess = cache(async (userId: string) => {
  const rows = unwrap<Raw[]>(
    await db().from(T.users).select(USER_COLUMNS).eq("id", userId).limit(1)
  );
  const user = rows[0] ? toUser(rows[0]) : null;
  if (!user || !user.active) return null;

  const { roleName, permissions } = await loadRoleAndPermissions(user.roleId);
  return {
    name: user.name || user.email,
    email: user.email,
    roleId: user.roleId ?? "",
    roleName,
    permissions,
  };
});
