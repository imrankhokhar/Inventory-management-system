import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { db } from "@/lib/supabase";
import { ALL_PERMISSION_KEYS } from "@/lib/permission-keys";
import { verifyPassword } from "@/lib/auth-users";

/**
 * Login flow
 * 1. Email + password are checked by Supabase Auth (Authentication -> Users),
 *    because the "User" table has no password column.
 * 2. The matching row in the "User" table supplies name, role and Active flag.
 * 3. Permissions come from "RolePermissions" -> "Permissions"."Key".
 *    A role named "Admin" always gets every permission.
 *
 * Table / column names below match the existing Supabase tables exactly.
 */

type AppUserRow = {
  id: string | number;
  Name: string | null;
  Email: string | null;
  RoleID: string | number | null;
  Active: boolean | null;
};

/** Finds the row in "User" by email (case-insensitive), falling back to the auth user id. */
async function findAppUser(email: string, authUserId: string) {
  const columns = "id, Name, Email, RoleID, Active";

  const exact = await db().from("User").select(columns).eq("Email", email).limit(1);
  if (exact.error) throw new Error(`[auth] Reading "User" failed: ${exact.error.message}`);
  if (exact.data?.[0]) return exact.data[0] as AppUserRow;

  // Case-insensitive match (escape LIKE wildcards so "_" and "%" match literally).
  const pattern = email.replace(/[\\%_]/g, (c) => `\\${c}`);
  const loose = await db().from("User").select(columns).ilike("Email", pattern).limit(1);
  if (loose.error) throw new Error(`[auth] Reading "User" failed: ${loose.error.message}`);
  if (loose.data?.[0]) return loose.data[0] as AppUserRow;

  // If "User".id is the Supabase Auth user id.
  const byId = await db().from("User").select(columns).eq("id", authUserId).limit(1);
  if (!byId.error && byId.data?.[0]) return byId.data[0] as AppUserRow;

  return null;
}

async function loadRoleAndPermissions(roleId: string | number | null) {
  if (roleId === null || roleId === undefined || roleId === "") {
    return { roleName: "No role", permissions: [] as string[] };
  }

  const role = await db().from("Role").select("id, Name").eq("id", roleId).maybeSingle();
  if (role.error) throw new Error(`[auth] Reading "Role" failed: ${role.error.message}`);

  const roleName: string = role.data?.Name ?? "No role";

  if (roleName.trim().toLowerCase() === "admin") {
    return { roleName, permissions: [...ALL_PERMISSION_KEYS] as string[] };
  }

  const links = await db()
    .from("RolePermissions")
    .select("PermissionId")
    .eq("RoleId", roleId);
  if (links.error) {
    throw new Error(`[auth] Reading "RolePermissions" failed: ${links.error.message}`);
  }

  const permissionIds = (links.data ?? []).map((row) => row.PermissionId);
  if (permissionIds.length === 0) {
    return { roleName, permissions: [] as string[] };
  }

  const perms = await db().from("Permissions").select("Key").in("id", permissionIds);
  if (perms.error) {
    throw new Error(`[auth] Reading "Permissions" failed: ${perms.error.message}`);
  }

  const permissions = (perms.data ?? [])
    .map((row) => row.Key as string | null)
    .filter((key): key is string => Boolean(key));

  return { roleName, permissions };
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = credentials?.email?.toString().trim().toLowerCase();
        const password = credentials?.password?.toString() ?? "";

        if (!email || !password) {
          return null;
        }

        const authUserId = await verifyPassword(email, password);
        if (!authUserId) {
          return null;
        }

        const user = await findAppUser(email, authUserId);
        if (!user) {
          console.warn(`[auth] ${email} signed in to Supabase Auth but has no row in "User".`);
          return null;
        }

        if (user.Active === false) {
          console.warn(`[auth] ${email} is marked inactive.`);
          return null;
        }

        const { roleName, permissions } = await loadRoleAndPermissions(user.RoleID);

        return {
          id: String(user.id),
          name: user.Name ?? email,
          email: user.Email ?? email,
          roleId: user.RoleID === null ? "" : String(user.RoleID),
          roleName,
          permissions,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id!;
        token.roleId = user.roleId;
        token.roleName = user.roleName;
        token.permissions = user.permissions;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.roleId = token.roleId as string;
        session.user.roleName = token.roleName as string;
        session.user.permissions = (token.permissions as string[]) ?? [];
      }
      return session;
    },
  },
});
