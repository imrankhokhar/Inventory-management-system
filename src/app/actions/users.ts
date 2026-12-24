"use server";

import { revalidatePath } from "next/cache";
import { db, unwrap } from "@/lib/supabase";
import { requirePermission } from "@/lib/permissions";
import { T, nowIso } from "@/lib/tables";
import { deleteAuthUserByEmail, updateAuthUserByEmail } from "@/lib/auth-users";
import {
  createUserWithLogin,
  findUserByEmail,
  getUserById,
} from "@/lib/user-accounts";

export type UserFormState = {
  error?: string;
  success?: boolean;
};

export async function createUser(
  _prev: UserFormState,
  formData: FormData
): Promise<UserFormState> {
  await requirePermission("users.create");

  const name = formData.get("name")?.toString().trim() ?? "";
  const email = formData.get("email")?.toString().trim().toLowerCase() ?? "";
  const password = formData.get("password")?.toString() ?? "";
  const roleId = formData.get("roleId")?.toString() || null;

  if (!name || !email || !password) {
    return { error: "Name, email, and password are required." };
  }

  if (password.length < 6) {
    return { error: "Password must be at least 6 characters." };
  }

  try {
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
  await requirePermission("users.edit");

  const name = formData.get("name")?.toString().trim() ?? "";
  const email = formData.get("email")?.toString().trim().toLowerCase() ?? "";
  const roleId = formData.get("roleId")?.toString() || null;
  const password = formData.get("password")?.toString() ?? "";
  const active = formData.get("active")?.toString() === "on";

  if (!name || !email) {
    return { error: "Name and email are required." };
  }

  if (password && password.length < 6) {
    return { error: "Password must be at least 6 characters." };
  }

  try {
    const current = await getUserById(id);
    if (!current) {
      return { error: "User not found." };
    }

    if (email !== current.email.toLowerCase()) {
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

export async function deleteUser(id: string) {
  const session = await requirePermission("users.delete");
  if (session.user.id === id) {
    throw new Error("You cannot delete your own account.");
  }

  const user = await getUserById(id);
  unwrap(await db().from(T.users).delete().eq("id", id));
  if (user?.email) {
    await deleteAuthUserByEmail(user.email);
  }
  revalidatePath("/users");
}
