"use server";

import { revalidatePath } from "next/cache";
import { db, isUniqueViolation, unwrap, unwrapCount } from "@/lib/supabase";
import { requirePermission } from "@/lib/permissions";
import { T, escapeLike, nowIso } from "@/lib/tables";
import { ALL_PERMISSION_KEYS } from "@/lib/permission-keys";
import {
  coversPermissions,
  isAdminRoleName,
  loadRoleAndPermissions,
  permissionKeysByIds,
} from "@/lib/access";

export type RoleFormState = {
  error?: string;
  success?: boolean;
};

async function nameTaken(name: string, exceptId?: string) {
  let query = db().from(T.roles).select("id").ilike("Name", escapeLike(name)).limit(1);
  if (exceptId) query = query.neq("id", exceptId);
  return unwrap<unknown[]>(await query).length > 0;
}

/**
 * Replaces a role's permissions in "RolePermissions". Only touches what changed,
 * and adds before removing, so a failed save never wipes existing permissions.
 */
async function setRolePermissions(roleId: string, permissionIds: string[]) {
  const links = unwrap<{ PermissionId: unknown }[]>(
    await db().from(T.rolePermissions).select("PermissionId").eq("RoleId", roleId)
  );
  const current = new Set(links.map((row) => String(row.PermissionId)));
  const wanted = new Set(permissionIds);
  const added = [...wanted].filter((id) => !current.has(id));
  const removed = [...current].filter((id) => !wanted.has(id));

  if (added.length > 0) {
    unwrap(
      await db()
        .from(T.rolePermissions)
        .insert(added.map((permissionId) => ({ RoleId: roleId, PermissionId: permissionId })))
    );
  }
  if (removed.length > 0) {
    unwrap(
      await db()
        .from(T.rolePermissions)
        .delete()
        .eq("RoleId", roleId)
        .in("PermissionId", removed)
    );
  }
}

/** True if a role with this name and these permissions stays within `own`. */
async function canGrant(own: string[], name: string, permissionIds: string[]) {
  const keys = isAdminRoleName(name)
    ? [...ALL_PERMISSION_KEYS]
    : await permissionKeysByIds(permissionIds);
  return coversPermissions(own, keys);
}

async function canManageRole(own: string[], roleId: string) {
  const { permissions } = await loadRoleAndPermissions(roleId);
  return coversPermissions(own, permissions);
}

export async function createRole(
  _prev: RoleFormState,
  formData: FormData
): Promise<RoleFormState> {
  const session = await requirePermission("roles.manage");

  const name = formData.get("name")?.toString().trim() ?? "";
  const description = formData.get("description")?.toString().trim() || null;
  const permissionIds = formData.getAll("permissionIds").map(String);

  if (!name) {
    return { error: "Role name is required." };
  }

  try {
    if (!(await canGrant(session.user.permissions, name, permissionIds))) {
      return { error: "You can't give a role more access than your own." };
    }
    if (await nameTaken(name)) {
      return { error: "A role with this name already exists." };
    }

    const now = nowIso();
    const created = unwrap<{ id: unknown }[]>(
      await db()
        .from(T.roles)
        .insert({ Name: name, Description: description, created_at: now, updated_at: now })
        .select("id")
    );
    const roleId = String(created[0].id);

    try {
      await setRolePermissions(roleId, permissionIds);
    } catch (error) {
      // Don't leave a half-created role behind.
      await db().from(T.roles).delete().eq("id", roleId);
      throw error;
    }

    revalidatePath("/roles");
    return { success: true };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: "A role with this name already exists." };
    }
    console.error(error);
    return { error: error instanceof Error ? error.message : "Failed to create role." };
  }
}

export async function updateRole(
  id: string,
  _prev: RoleFormState,
  formData: FormData
): Promise<RoleFormState> {
  const session = await requirePermission("roles.manage");

  const name = formData.get("name")?.toString().trim() ?? "";
  const description = formData.get("description")?.toString().trim() || null;
  const permissionIds = formData.getAll("permissionIds").map(String);

  if (!name) {
    return { error: "Role name is required." };
  }

  try {
    if (!(await canManageRole(session.user.permissions, id))) {
      return { error: "You can't edit a role that has more access than you." };
    }
    if (!(await canGrant(session.user.permissions, name, permissionIds))) {
      return { error: "You can't give a role more access than your own." };
    }
    // Admin access depends on this name, so renaming it would leave no Admins.
    const { roleName } = await loadRoleAndPermissions(id);
    if (isAdminRoleName(roleName) && !isAdminRoleName(name)) {
      return { error: "The Admin role can't be renamed." };
    }
    if (await nameTaken(name, id)) {
      return { error: "A role with this name already exists." };
    }
    unwrap(
      await db()
        .from(T.roles)
        .update({ Name: name, Description: description, updated_at: nowIso() })
        .eq("id", id)
    );
    await setRolePermissions(id, permissionIds);
    revalidatePath("/roles");
    return { success: true };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: "A role with this name already exists." };
    }
    console.error(error);
    return { error: error instanceof Error ? error.message : "Failed to update role." };
  }
}

/** Returns errors instead of throwing, because production hides thrown messages. */
export async function deleteRole(id: string): Promise<{ error?: string }> {
  const session = await requirePermission("roles.manage");
  if (!(await canManageRole(session.user.permissions, id))) {
    return { error: "You can't delete a role that has more access than you." };
  }

  const usersCount = unwrapCount(
    await db()
      .from(T.users)
      .select("id", { count: "exact", head: true })
      .eq("RoleID", id)
  );
  if (usersCount > 0) {
    return { error: "This role is assigned to users. Give them another role first." };
  }

  unwrap(await db().from(T.rolePermissions).delete().eq("RoleId", id));
  unwrap(await db().from(T.roles).delete().eq("id", id));
  revalidatePath("/roles");
  return {};
}
