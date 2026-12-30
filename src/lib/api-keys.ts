// Server-only: personal keys that connect an AI model to one user's account.
import { createHash, randomBytes } from "crypto";
import type { Session } from "next-auth";
import { loadCurrentAccess } from "@/lib/access";
import { DbError, db, unwrap } from "@/lib/supabase";
import { T, nowIso } from "@/lib/tables";

type Raw = Record<string, unknown>;

export type ApiKeyInfo = {
  id: string;
  name: string;
  hint: string;
  createdAt: string;
  lastUsedAt: string | null;
};

export const MAX_KEYS = 10;

const KEY_PATTERN = /^ims_[A-Za-z0-9_-]{43}$/;
const LAST_USED_EVERY_MS = 60_000;

// Only this hash is stored, so the keys can't be read from the database.
const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");

/** True when the "ApiKey" table hasn't been added in Supabase yet. */
export function isKeyTableMissing(error: unknown) {
  return error instanceof DbError && (error.code === "PGRST205" || error.code === "42P01");
}

export async function listApiKeys(userId: string): Promise<ApiKeyInfo[]> {
  const rows = unwrap<Raw[]>(
    await db()
      .from(T.apiKeys)
      .select("id, Name, Hint, CreatedAt, LastUsedAt")
      .eq("UserId", userId)
      .order("CreatedAt", { ascending: false })
  );
  return rows.map((row) => ({
    id: String(row.id),
    name: String(row.Name ?? ""),
    hint: String(row.Hint ?? ""),
    createdAt: String(row.CreatedAt),
    lastUsedAt: row.LastUsedAt ? String(row.LastUsedAt) : null,
  }));
}

/** Returns the new key. This is the only time it exists in readable form. */
export async function addApiKey(userId: string, name: string) {
  const key = `ims_${randomBytes(32).toString("base64url")}`;
  unwrap(
    await db().from(T.apiKeys).insert({
      UserId: userId,
      Name: name,
      KeyHash: hashKey(key),
      Hint: key.slice(-4),
      CreatedAt: nowIso(),
    })
  );
  return key;
}

/** Deletes a key, but only if it belongs to this user. */
export async function removeApiKey(userId: string, id: string) {
  unwrap(await db().from(T.apiKeys).delete().eq("id", id).eq("UserId", userId));
}

/**
 * The key owner's current name, role and permissions, or null if the key is
 * unknown or its owner was deleted or deactivated. Read on every request, so
 * role changes and deleted keys take effect immediately.
 */
export async function sessionForKey(key: string): Promise<Session | null> {
  if (!KEY_PATTERN.test(key)) return null;

  const rows = unwrap<Raw[]>(
    await db()
      .from(T.apiKeys)
      .select("id, UserId, LastUsedAt")
      .eq("KeyHash", hashKey(key))
      .limit(1)
  );
  if (!rows[0]) return null;

  const userId = String(rows[0].UserId);
  const access = await loadCurrentAccess(userId);
  if (!access) return null;

  const lastUsed = rows[0].LastUsedAt ? Date.parse(String(rows[0].LastUsedAt)) : 0;
  if (Date.now() - lastUsed > LAST_USED_EVERY_MS) {
    const saved = await db()
      .from(T.apiKeys)
      .update({ LastUsedAt: nowIso() })
      .eq("id", rows[0].id);
    if (saved.error) console.error("[api-keys] Saving LastUsedAt failed:", saved.error.message);
  }

  return {
    user: { id: userId, ...access },
    expires: new Date(Date.now() + LAST_USED_EVERY_MS).toISOString(),
  };
}
