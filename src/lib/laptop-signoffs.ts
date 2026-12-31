// Server-only: reads and saves laptop sign-offs. The CNIC and signature are only
// fetched for people who may see them.
import { EMPLOYEE_PRIVATE } from "@/lib/assigned-employee";
import { hasPermission } from "@/lib/permissions";
import {
  EMPTY_SIGNOFF,
  SIGNOFF_ROLES,
  checkSignoff,
  samePerson,
  signoffInput,
  type Signoff,
  type SignoffRole,
  type Signoffs,
} from "@/lib/signoff";
import { DbError, db, unwrap } from "@/lib/supabase";
import { T, nowIso } from "@/lib/tables";

type Raw = Record<string, unknown>;

const PUBLIC_COLUMNS = "InventoryId, Role, PersonName, EmployeeId, Designation, SignedOn, Via";
/** Supabase returns at most 1,000 rows per request. */
const BATCH = 1000;
const TABLE_MISSING =
  'Not saved: handover and surrender details need the "LaptopSignoff" table in Supabase first.';

function isTableMissing(error: unknown) {
  return error instanceof DbError && (error.code === "PGRST205" || error.code === "42P01");
}

/**
 * Sign-offs by item id, or null if the table hasn't been added in Supabase.
 * Signatures are large, so they are only included when asked for.
 */
async function load(ids: string[], permissions: string[], signatures: boolean) {
  const found = new Map<string, Signoffs>();
  if (ids.length === 0) return found;
  const canSeePrivate = hasPermission(permissions, EMPLOYEE_PRIVATE);
  const columns = [
    PUBLIC_COLUMNS,
    ...(canSeePrivate ? ["CnicNumber"] : []),
    ...(canSeePrivate && signatures ? ["Signature"] : []),
  ].join(", ");
  try {
    const rows = unwrap<Raw[]>(
      await db().from(T.laptopSignoffs).select(columns).in("InventoryId", ids)
    );
    const text = (value: unknown) => (value ? String(value) : "");
    for (const row of rows) {
      const id = String(row.InventoryId);
      const signoff: Signoff = {
        name: text(row.PersonName),
        employeeId: text(row.EmployeeId),
        designation: text(row.Designation),
        date: text(row.SignedOn).slice(0, 10),
        via: text(row.Via),
        ...(canSeePrivate && { cnic: text(row.CnicNumber) }),
        ...(canSeePrivate && signatures && { signature: text(row.Signature) }),
      };
      found.set(id, { ...found.get(id), [row.Role as SignoffRole]: signoff });
    }
    return found;
  } catch (error) {
    if (isTableMissing(error)) return null;
    throw error;
  }
}

export async function signoffsFor(ids: string[], permissions: string[], signatures = false) {
  return (await load(ids, permissions, signatures)) ?? new Map<string, Signoffs>();
}

/** Names and employee IDs by item id, for searching. */
export async function searchableSignoffs() {
  const found = new Map<string, string[]>();
  try {
    for (let start = 0; ; start += BATCH) {
      const rows = unwrap<Raw[]>(
        await db()
          .from(T.laptopSignoffs)
          .select("InventoryId, Role, PersonName, EmployeeId")
          .order("InventoryId", { ascending: true })
          .order("Role", { ascending: true })
          .range(start, start + BATCH - 1)
      );
      for (const row of rows) {
        const id = String(row.InventoryId);
        const words = [row.PersonName, row.EmployeeId].filter(Boolean).map(String);
        found.set(id, [...(found.get(id) ?? []), ...words]);
      }
      if (rows.length < BATCH) break;
    }
  } catch (error) {
    if (!isTableMissing(error)) throw error;
  }
  return found;
}

/**
 * Checks the handover and surrender sections and returns how to save them.
 * `save` is missing when the form didn't have them. Private fields sent by
 * someone who may not edit them are ignored, and the saved ones stay.
 */
export async function prepareSignoffs(
  formData: FormData,
  { type, permissions, userId }: { type?: string; permissions: string[]; userId: string }
): Promise<{ error?: string; save?: (inventoryId: string) => Promise<void> }> {
  if (type && type !== "Laptop") return {};
  const canSeePrivate = hasPermission(permissions, EMPLOYEE_PRIVATE);
  const wanted: { role: SignoffRole; signoff: Signoff | null }[] = [];

  for (const { role, fields } of SIGNOFF_ROLES) {
    if (!formData.has(signoffInput(role, "name"))) continue;
    const input: Signoff = { ...EMPTY_SIGNOFF };
    for (const { name } of fields) input[name] = formData.get(signoffInput(role, name))?.toString() ?? "";
    const checked = checkSignoff(role, input, canSeePrivate);
    if ("error" in checked) return checked;
    wanted.push({ role, signoff: checked.signoff });
  }
  if (wanted.length === 0) return {};

  // Asked before anything is saved. No item has this id.
  if (!(await load(["00000000-0000-0000-0000-000000000000"], [], false))) {
    return wanted.some(({ signoff }) => signoff) ? { error: TABLE_MISSING } : {};
  }

  return {
    save: async (inventoryId) => {
      const saved = (await signoffsFor([inventoryId], permissions, true)).get(inventoryId) ?? {};
      for (const { role, signoff } of wanted) {
        const before = saved[role];
        if (!signoff) {
          if (before) {
            unwrap(
              await db()
                .from(T.laptopSignoffs)
                .delete()
                .eq("InventoryId", inventoryId)
                .eq("Role", role)
            );
          }
          continue;
        }
        const keys = Object.keys(signoff) as (keyof Signoff)[];
        if (before && keys.every((key) => (before[key] ?? "") === (signoff[key] ?? ""))) continue;

        const row: Raw = {
          InventoryId: inventoryId,
          Role: role,
          PersonName: signoff.name,
          EmployeeId: signoff.employeeId || null,
          Designation: signoff.designation || null,
          SignedOn: signoff.date || null,
          Via: signoff.via || null,
          UpdatedbyId: userId,
          UpdatedAt: nowIso(),
        };
        if (canSeePrivate || (before && !samePerson(before, signoff))) {
          row.CnicNumber = signoff.cnic || null;
          row.Signature = signoff.signature || null;
        }
        // One at a time: rows with different columns can't share a request.
        unwrap(
          await db().from(T.laptopSignoffs).upsert(row, { onConflict: "InventoryId,Role" })
        );
      }
    },
  };
}
