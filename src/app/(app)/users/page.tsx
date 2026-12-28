import { db, unwrap } from "@/lib/supabase";
import { requirePermission, hasPermission } from "@/lib/permissions";
import { coversPermissions, loadRoleAndPermissions } from "@/lib/access";
import { deleteUser } from "@/app/actions/users";
import { UsersManager } from "@/components/users/UsersManager";
import { ROLE_COLUMNS, T, USER_COLUMNS, toRole, toUser } from "@/lib/tables";

export default async function UsersPage() {
  const session = await requirePermission("users.view");

  const [userRows, roleRows] = await Promise.all([
    db().from(T.users).select(USER_COLUMNS).order("Created_at", { ascending: false }),
    db().from(T.roles).select(ROLE_COLUMNS).order("Name"),
  ]);

  const users = unwrap<Record<string, unknown>[]>(userRows).map(toUser);
  const roles = unwrap<Record<string, unknown>[]>(roleRows).map(toRole);
  const roleNames = new Map(roles.map((r) => [r.id, r.name]));

  // Roles this user may assign: only those within their own access.
  const roleAccess = await Promise.all(roles.map((r) => loadRoleAndPermissions(r.id)));
  const assignableRoles = roles.filter((_, i) =>
    coversPermissions(session.user.permissions, roleAccess[i].permissions)
  );
  const assignableIds = new Set(assignableRoles.map((r) => r.id));

  const serializedUsers = users.map((user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    roleId: user.roleId ?? "",
    roleName: (user.roleId && roleNames.get(user.roleId)) || "—",
    active: user.active,
    // Users without a (known) role have no access, so anyone may manage them.
    manageable:
      !user.roleId || !roleNames.has(user.roleId) || assignableIds.has(user.roleId),
    createdAt: new Date(user.createdAt).toISOString(),
  }));

  return (
    <UsersManager
      users={serializedUsers}
      roles={assignableRoles.map((r) => ({ id: r.id, name: r.name }))}
      currentUserId={session.user.id}
      canCreate={hasPermission(session.user.permissions, "users.create")}
      canEdit={hasPermission(session.user.permissions, "users.edit")}
      canDelete={hasPermission(session.user.permissions, "users.delete")}
      deleteUserAction={deleteUser}
    />
  );
}
