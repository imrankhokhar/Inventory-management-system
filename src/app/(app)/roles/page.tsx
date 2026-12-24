import { db, unwrap } from "@/lib/supabase";
import { requirePermission, hasPermission } from "@/lib/permissions";
import { deleteRole } from "@/app/actions/roles";
import { RolesManager } from "@/components/roles/RolesManager";
import {
  PERMISSION_COLUMNS,
  ROLE_COLUMNS,
  T,
  toPermission,
  toRole,
} from "@/lib/tables";
import { countBy } from "@/lib/queries";
import { ensurePermissions } from "@/lib/permissions-sync";

export default async function RolesPage() {
  const session = await requirePermission("roles.view");

  // Fill the "Permissions" table with anything missing (and link all to Admin).
  let syncError: string | null = null;
  try {
    await ensurePermissions();
  } catch (error) {
    syncError = error instanceof Error ? error.message : String(error);
    console.error("[roles] Could not add permissions:", syncError);
  }

  const [roleRows, permissionRows, linkRows, userCounts] = await Promise.all([
    db().from(T.roles).select(ROLE_COLUMNS).order("Name"),
    db().from(T.permissions).select(PERMISSION_COLUMNS).order("Key"),
    db().from(T.rolePermissions).select("RoleId, PermissionId"),
    countBy(T.users, "RoleID"),
  ]);

  const roles = unwrap<Record<string, unknown>[]>(roleRows).map(toRole);
  const permissions = unwrap<Record<string, unknown>[]>(permissionRows).map(toPermission);
  const links = unwrap<{ RoleId: unknown; PermissionId: unknown }[]>(linkRows);

  const permissionById = new Map(permissions.map((p) => [p.id, p]));
  const idsByRole = new Map<string, string[]>();
  for (const link of links) {
    const roleId = String(link.RoleId);
    const list = idsByRole.get(roleId) ?? [];
    list.push(String(link.PermissionId));
    idsByRole.set(roleId, list);
  }

  return (
    <>
    {syncError && (
      <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        Couldn&apos;t add the permission list to the &quot;Permissions&quot; table: {syncError}
      </div>
    )}
    <RolesManager
      roles={roles.map((role) => {
        const permissionIds = idsByRole.get(role.id) ?? [];
        return {
          id: role.id,
          name: role.name,
          description: role.description,
          userCount: userCounts.get(role.id) ?? 0,
          permissionIds,
          permissionNames: permissionIds
            .map((id) => permissionById.get(id)?.name)
            .filter((name): name is string => Boolean(name)),
        };
      })}
      permissions={permissions.map(({ id, key, name, description }) => ({
        id,
        key,
        name,
        description,
      }))}
      canManage={hasPermission(session.user.permissions, "roles.manage")}
      deleteRoleAction={deleteRole}
    />
    </>
  );
}
