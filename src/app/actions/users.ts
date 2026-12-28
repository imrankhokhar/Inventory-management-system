"use server";

import { revalidatePath } from "next/cache";
import { db, unwrap } from "@/lib/supabase";
import { requirePermission } from "@/lib/permissions";
import { T, nowIso } from "@/lib/tables";
import { coversPermissions, isLastActiveAdmin, loadRoleAndPermissions } from "@/lib/access";
import { deleteAuthUserByEmail, updateAuthUserByEmail } from "@/lib/auth-users";
import {
  createUserWithLogin,
  findUserByEmail,
  getUserById,
} from "@/lib/user-accounts";
import { emailError, newPasswordError } from "@/lib/validation";

export type UserFormState = {
  error?: string;
  success?: boolean;
};

const LAST_ADMIN_ERROR =
  "This is the only active Admin. Make another user an Admin first.";

/** True if the role gives nothing beyond the signed-in user's own access. */
async function canManageRole(ownPermissions: string[], roleId: string | null) {
  const { permissions } = await loadRoleAndPermissions(roleId);
  return coversPermissions(ownPermissions, permissions);
}

export async function createUser(
  _prev: UserFormState,
  formData: FormData
): Promise<UserFormState> {
  const session = await requirePermission("users.create");

  const name = formData.get("name")?.toString().trim() ?? "";
  const email = formData.get("email")?.toString().trim().toLowerCase() ?? "";
  const password = formData.get("password")?.toString() ?? "";
  const roleId = formData.get("roleId")?.toString() || null;

  if (!name || !email || !password) {
    return { error: "Name, email, and password are required." };
  }

  const invalid = emailError(email) ?? newPasswordError(password);
  if (invalid) return { error: invalid };

  try {
    if (!(await canManageRole(session.user.permissions, roleId))) {
      return { error: "You can't assign a role with more access than your own." };
    }
    await createUserWithLogin({ name, email, password, roleId });
    revalidatePath("/users");
    return { success: true };
  } catch (error) {
    console.error(error);
    return { error: error instanceof Error ? error.message : "Failed to create user." };
  }
}

export async function updateUser(
  id: string,
  _prev: UserFormState,
  formData: FormData
): Promise<UserFormState> {
  const session = await requirePermission("users.edit");

  const name = formData.get("name")?.toString().trim() ?? "";
  const email = formData.get("email")?.toString().trim().toLowerCase() ?? "";
  const roleId = formData.get("roleId")?.toString() || null;
  const password = formData.get("password")?.toString() ?? "";
  const active = formData.get("active")?.toString() === "on";

  if (!name || !email) {
    return { error: "Name and email are required." };
  }

  const passwordInvalid = password && newPasswordError(password);
  if (passwordInvalid) return { error: passwordInvalid };

  try {
    const current = await getUserById(id);
    if (!current) {
      return { error: "User not found." };
    }

    if (!(await canManageRole(session.user.permissions, current.roleId))) {
      return { error: "You can't edit a user who has more access than you." };
    }
    if (
      roleId &&
      roleId !== current.roleId &&
      !(await canManageRole(session.user.permissions, roleId))
    ) {
      return { error: "You can't assign a role with more access than your own." };
    }

    // Keep at least one active Admin, so nobody can lock everyone out.
    const roleChanged = Boolean(roleId) && roleId !== current.roleId;
    const deactivated = current.active && !active;
    if (current.id === session.user.id) {
      if (deactivated) return { error: "You can't deactivate your own account." };
      if (roleChanged) return { error: "You can't change your own role." };
    }
    if ((roleChanged || deactivated) && (await isLastActiveAdmin(current.id))) {
      return { error: LAST_ADMIN_ERROR };
    }

    if (email !== current.email.toLowerCase()) {
      const emailInvalid = emailError(email);
      if (emailInvalid) return { error: emailInvalid };

      const clash = await findUserByEmail(email);
      if (clash && clash.id !== id) {
        return { error: "That email is already in use." };
      }
    }

    // Keep the Supabase Auth login in step (email and/or password).
    await updateAuthUserByEmail(current.email, {
      email,
      password: password || undefined,
    });

    const fields: Record<string, unknown> = {
      Name: name,
      Email: email,
      Active: active,
      Updated_at: nowIso(),
    };
    if (roleId) fields.RoleID = roleId;

    unwrap(await db().from(T.users).update(fields).eq("id", id));
    revalidatePath("/users");
    return { success: true };
  } catch (error) {
    console.error(error);
    return { error: error instanceof Error ? error.message : "Failed to update user." };
  }
}

/** Returns errors instead of throwing, because production hides thrown messages. */
export async function deleteUser(id: string): Promise<{ error?: string }> {
  const session = await requirePermission("users.delete");

  const user = await getUserById(id);
  if (!user) return { error: "User not found." };
  if (user.id === session.user.id) {
    return { error: "You can't delete your own account." };
  }
  if (!(await canManageRole(session.user.permissions, user.roleId))) {
    return { error: "You can't delete a user who has more access than you." };
  }
  if (await isLastActiveAdmin(user.id)) return { error: LAST_ADMIN_ERROR };

  unwrap(await db().from(T.users).delete().eq("id", id));
  if (user.email) {
    await deleteAuthUserByEmail(user.email);
  }
  revalidatePath("/users");
  return {};
}
