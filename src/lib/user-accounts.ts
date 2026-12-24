// Server-only helpers for "User" rows + Supabase Auth logins.
// Kept out of the "use server" actions file so they are NOT exposed as
// publicly callable server actions. Callers must check permissions first.
import { db, unwrap } from "@/lib/supabase";
import { T, USER_COLUMNS, escapeLike, nowIso, toUser } from "@/lib/tables";
import { createAuthUser, deleteAuthUserByEmail } from "@/lib/auth-users";

export async function findUserByEmail(email: string) {
  const rows = unwrap<Record<string, unknown>[]>(
    await db().from(T.users).select(USER_COLUMNS).ilike("Email", escapeLike(email)).limit(1)
  );
  return rows[0] ? toUser(rows[0]) : null;
}

export async function getUserById(id: string) {
  const rows = unwrap<Record<string, unknown>[]>(
    await db().from(T.users).select(USER_COLUMNS).eq("id", id).limit(1)
  );
  return rows[0] ? toUser(rows[0]) : null;
}

/**
 * Creates a Supabase Auth login plus the matching "User" row.
 * If a database trigger already created the "User" row, it is updated instead.
 * If roleId is empty, RoleID is left to the database default.
 */
export async function createUserWithLogin(input: {
  name: string;
  email: string;
  password: string;
  roleId?: string | null;
}) {
  if (await findUserByEmail(input.email)) {
    throw new Error("A user with this email already exists.");
  }

  const authUserId = await createAuthUser(input.email, input.password, input.name);

  try {
    const now = nowIso();
    const fields: Record<string, unknown> = {
      Name: input.name,
      Email: input.email,
      Active: true,
      Updated_at: now,
    };
    if (input.roleId) fields.RoleID = input.roleId;

    // A trigger on auth.users may have inserted the row already.
    const existing = await findUserByEmail(input.email);
    if (existing) {
      unwrap(await db().from(T.users).update(fields).eq("id", existing.id));
      return;
    }

    const inserted = await db().from(T.users).insert({ ...fields, Created_at: now });
    if (inserted.error && /null value in column "id"/i.test(inserted.error.message)) {
      // "User".id has no default: use the Supabase Auth id.
      unwrap(await db().from(T.users).insert({ ...fields, Created_at: now, id: authUserId }));
    } else {
      unwrap(inserted);
    }
  } catch (error) {
    // Roll back the login so the email can be used again.
    await deleteAuthUserByEmail(input.email).catch(() => undefined);
    throw error;
  }
}

