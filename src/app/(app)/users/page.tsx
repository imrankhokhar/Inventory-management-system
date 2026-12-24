import { db, unwrap } from "@/lib/supabase";
import { requirePermission, hasPermission } from "@/lib/permissions";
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

  const serializedUsers = users.map((user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    roleId: user.roleId ?? "",
    roleName: (user.roleId && roleNames.get(user.roleId)) || "—",
    active: user.active,
    createdAt: new Date(user.createdAt).toISOString(),
  }));

  return (
    <UsersManager
      users={serializedUsers}
      roles={roles.map((r) => ({ id: r.id, name: r.name }))}
      currentUserId={session.user.id}
      canCreate={hasPermission(session.user.permissions, "users.create")}
      canEdit={hasPermission(session.user.permissions, "users.edit")}
      canDelete={hasPermission(session.user.permissions, "users.delete")}
      deleteUserAction={deleteUser}
    />
  );
}
