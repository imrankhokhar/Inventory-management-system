import { randomUUID } from "crypto";
import { db, unwrap } from "@/lib/supabase";
import { T, escapeLike, nowIso } from "@/lib/tables";
import { PERMISSION_DEFINITIONS } from "@/lib/permission-keys";

type Raw = Record<string, unknown>;

/**
 * Makes sure every permission the app uses exists in the "Permissions" table,
 * and that the role named "Admin" is linked to all of them in "RolePermissions".
 * Safe to call on every page load: it only inserts what is missing.
 */
export async function ensurePermissions() {
  const existing = unwrap<Raw[]>(await db().from(T.permissions).select("id, Key"));
  const existingKeys = new Set(existing.map((row) => String(row.Key)));

  const missing = PERMISSION_DEFINITIONS.filter((p) => !existingKeys.has(p.key));
  if (missing.length > 0) {
    const now = nowIso();
    const rows = missing.map((p) => ({
      Key: p.key,
      Name: p.name,
      Description: p.description,
      created_at: now,
    }));
    await insertWithIdFallback(T.permissions, rows, existing);
  }

  await linkAllPermissionsToAdmin();
}

/**
 * Inserts rows, letting the database generate ids. If the "id" column has no
 * default, retries with ids generated here (numeric, or UUID for uuid columns).
 */
async function insertWithIdFallback(table: string, rows: Raw[], existing: Raw[]) {
  // Upsert on the unique "Key" column and skip rows that already exist, so two
  // page loads running at the same moment can't collide.
  const first = await db()
    .from(table)
    .upsert(rows, { onConflict: "Key", ignoreDuplicates: true });
  if (!first.error) return;
  if (isDuplicate(first.error.message)) return;

  if (!/null value in column "id"/i.test(first.error.message)) {
    unwrap(first);
  }

  // Try numeric ids continuing after the current maximum.
  const maxId = existing.reduce((max, row) => {
    const n = Number(row.id);
    return Number.isFinite(n) && n > max ? n : max;
  }, 0);
  const numeric = await db()
    .from(table)
    .upsert(
      rows.map((row, i) => ({ ...row, id: maxId + i + 1 })),
      { onConflict: "Key", ignoreDuplicates: true }
    );
  if (!numeric.error || isDuplicate(numeric.error.message)) return;

  if (/invalid input syntax for type uuid/i.test(numeric.error.message)) {
    const uuid = await db()
      .from(table)
      .upsert(
        rows.map((row) => ({ ...row, id: randomUUID() })),
        { onConflict: "Key", ignoreDuplicates: true }
      );
    if (!uuid.error || isDuplicate(uuid.error.message)) return;
    unwrap(uuid);
    return;
  }

  unwrap(numeric);
}

function isDuplicate(message: string) {
  return /duplicate key value/i.test(message);
}

async function linkAllPermissionsToAdmin() {
  const admins = unwrap<Raw[]>(
    await db().from(T.roles).select("id").ilike("Name", escapeLike("Admin")).limit(1)
  );
  const adminId = admins[0]?.id;
  if (adminId === undefined || adminId === null) return;

  const [permissions, links] = await Promise.all([
    db().from(T.permissions).select("id"),
    db().from(T.rolePermissions).select("PermissionId").eq("RoleId", adminId),
  ]);

  const linked = new Set(unwrap<Raw[]>(links).map((row) => String(row.PermissionId)));
  const toLink = unwrap<Raw[]>(permissions)
    .map((row) => row.id)
    .filter((id) => !linked.has(String(id)));

  if (toLink.length > 0) {
    const result = await db()
      .from(T.rolePermissions)
      .insert(toLink.map((permissionId) => ({ RoleId: adminId, PermissionId: permissionId })));
    // Another page load may have linked them a moment earlier.
    if (result.error && !isDuplicate(result.error.message)) unwrap(result);
  }
}
