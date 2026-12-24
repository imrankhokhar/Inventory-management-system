import { createClient } from "@supabase/supabase-js";
import { db } from "@/lib/supabase";

/**
 * Passwords live in Supabase Auth (Authentication -> Users), because the
 * "User" table has no password column. These helpers keep Supabase Auth in
 * step with the "User" table. Server-only (uses the service role key).
 */

/** Checks an email/password with Supabase Auth. Returns the auth user id, or null. */
export async function verifyPassword(email: string, password: string) {
  // Throwaway client so a signed-in session never replaces the service-role
  // key on the shared server client.
  const authClient = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );

  const { data, error } = await authClient.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    console.warn("[auth] Supabase Auth sign-in failed:", error?.message);
    return null;
  }

  await authClient.auth.signOut().catch(() => undefined);
  return data.user.id;
}

/** Finds a Supabase Auth user id by email (case-insensitive). */
export async function findAuthUserIdByEmail(email: string) {
  const target = email.trim().toLowerCase();
  const perPage = 1000;

  for (let page = 1; page <= 20; page++) {
    const { data, error } = await db().auth.admin.listUsers({ page, perPage });
    if (error) throw new Error(`Supabase Auth: ${error.message}`);
    const match = data.users.find((u) => u.email?.toLowerCase() === target);
    if (match) return match.id;
    if (data.users.length < perPage) break;
  }
  return null;
}

/** Creates a confirmed Supabase Auth user. Returns its id. */
export async function createAuthUser(email: string, password: string, name: string) {
  const { data, error } = await db().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name },
  });
  if (error || !data.user) {
    const message = error?.message ?? "Unknown error";
    if (/already.*(registered|exists)/i.test(message)) {
      throw new Error("A login with this email already exists in Supabase Auth.");
    }
    throw new Error(`Could not create login: ${message}`);
  }
  return data.user.id;
}

/** Updates email and/or password of the Supabase Auth user with this email. */
export async function updateAuthUserByEmail(
  currentEmail: string,
  changes: { email?: string; password?: string }
) {
  const id = await findAuthUserIdByEmail(currentEmail);
  if (!id) {
    if (changes.password) {
      throw new Error(
        "This user has no Supabase Auth login, so the password can't be changed. Create one under Authentication -> Users."
      );
    }
    return; // Nothing to sync.
  }

  const attrs: { email?: string; password?: string; email_confirm?: boolean } = {};
  if (changes.email && changes.email.toLowerCase() !== currentEmail.toLowerCase()) {
    attrs.email = changes.email;
    attrs.email_confirm = true;
  }
  if (changes.password) attrs.password = changes.password;
  if (Object.keys(attrs).length === 0) return;

  const { error } = await db().auth.admin.updateUserById(id, attrs);
  if (error) throw new Error(`Supabase Auth: ${error.message}`);
}

/** Deletes the Supabase Auth user with this email, if there is one. */
export async function deleteAuthUserByEmail(email: string) {
  const id = await findAuthUserIdByEmail(email);
  if (!id) return;
  const { error } = await db().auth.admin.deleteUser(id);
  if (error) throw new Error(`Supabase Auth: ${error.message}`);
}
