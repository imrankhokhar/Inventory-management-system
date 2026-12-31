// Server-only: reads and saves who laptops are assigned to. Private columns are
// only fetched for people who may see them, so they can't leak by accident.
import {
  EMPLOYEE_FIELDS,
  EMPLOYEE_PRIVATE,
  checkEmployee,
  sameEmployeeId,
  type AssignedEmployee,
} from "@/lib/assigned-employee";
import { hasPermission } from "@/lib/permissions";
import { DbError, db, unwrap } from "@/lib/supabase";
import { T, nowIso } from "@/lib/tables";

type Raw = Record<string, unknown>;

const PUBLIC_COLUMNS = "InventoryId, EmployeeId, EmployeeName, OfficialEmail";
const ALL_COLUMNS = `${PUBLIC_COLUMNS}, ContactNumber, CnicNumber, PersonalEmail`;
/** Supabase returns at most 1,000 rows per request. */
const BATCH = 1000;

const TABLE_MISSING =
  'Not saved: assigned employees need the "LaptopEmployee" table in Supabase first.';

function isTableMissing(error: unknown) {
  return error instanceof DbError && (error.code === "PGRST205" || error.code === "42P01");
}

function toEmployee(row: Raw, includePrivate: boolean): AssignedEmployee {
  const text = (value: unknown) => (value ? String(value) : "");
  return {
    employeeId: text(row.EmployeeId),
    employeeName: text(row.EmployeeName),
    officialEmail: text(row.OfficialEmail),
    ...(includePrivate && {
      contactNumber: text(row.ContactNumber),
      cnicNumber: text(row.CnicNumber),
      personalEmail: text(row.PersonalEmail),
    }),
  };
}

/** Employees by item id. Empty until the table has been added in Supabase. */
export async function employeesFor(inventoryIds: string[], permissions: string[]) {
  const employees = new Map<string, AssignedEmployee>();
  if (inventoryIds.length === 0) return employees;
  const includePrivate = hasPermission(permissions, EMPLOYEE_PRIVATE);
  try {
    const rows = unwrap<Raw[]>(
      await db()
        .from(T.laptopEmployees)
        .select(includePrivate ? ALL_COLUMNS : PUBLIC_COLUMNS)
        .in("InventoryId", inventoryIds)
    );
    for (const row of rows) employees.set(String(row.InventoryId), toEmployee(row, includePrivate));
  } catch (error) {
    if (!isTableMissing(error)) throw error;
  }
  return employees;
}

/** Every employee by item id, for searching. Never has the private fields. */
export async function searchableEmployees() {
  const employees = new Map<string, AssignedEmployee>();
  try {
    for (let start = 0; ; start += BATCH) {
      const rows = unwrap<Raw[]>(
        await db()
          .from(T.laptopEmployees)
          .select(PUBLIC_COLUMNS)
          .order("InventoryId", { ascending: true })
          .range(start, start + BATCH - 1)
      );
      for (const row of rows) employees.set(String(row.InventoryId), toEmployee(row, false));
      if (rows.length < BATCH) break;
    }
  } catch (error) {
    if (!isTableMissing(error)) throw error;
  }
  return employees;
}

/** True once the table can be read. Asked before saving anything else. */
async function tableExists() {
  const { error } = await db().from(T.laptopEmployees).select("InventoryId").limit(1);
  if (!error) return true;
  const failure = new DbError(error);
  if (isTableMissing(failure)) return false;
  throw failure;
}

/** The section as sent by the form, or null if the form didn't show it. */
function readEmployeeForm(formData: FormData): AssignedEmployee | null {
  if (!formData.has("employeeId")) return null;
  const input: AssignedEmployee = { employeeId: "", employeeName: "", officialEmail: "" };
  for (const { name } of EMPLOYEE_FIELDS) input[name] = formData.get(name)?.toString() ?? "";
  return input;
}

/**
 * Checks the section and returns how to save it. `save` is missing when there
 * is nothing to do. Private fields sent by someone who may not edit them are
 * ignored, and the saved ones stay as they are.
 */
export async function prepareEmployee(
  formData: FormData,
  { type, permissions, userId }: { type?: string; permissions: string[]; userId: string }
): Promise<{ error?: string; save?: (inventoryId: string) => Promise<void> }> {
  const input = readEmployeeForm(formData);
  if (!input || (type && type !== "Laptop")) return {};

  const canSeePrivate = hasPermission(permissions, EMPLOYEE_PRIVATE);
  const checked = checkEmployee(input, canSeePrivate);
  if ("error" in checked) return checked;
  const { employee } = checked;

  if (!(await tableExists())) return employee ? { error: TABLE_MISSING } : {};

  return {
    save: async (inventoryId) => {
      if (!employee) {
        unwrap(await db().from(T.laptopEmployees).delete().eq("InventoryId", inventoryId));
        return;
      }

      const row: Raw = {
        InventoryId: inventoryId,
        EmployeeId: employee.employeeId,
        EmployeeName: employee.employeeName,
        OfficialEmail: employee.officialEmail || null,
        UpdatedbyId: userId,
        UpdatedAt: nowIso(),
      };
      if (canSeePrivate) {
        row.ContactNumber = employee.contactNumber;
        row.CnicNumber = employee.cnicNumber;
        row.PersonalEmail = employee.personalEmail;
      } else {
        // Never leave one person's CNIC and phone number on someone else.
        const saved = (await employeesFor([inventoryId], [])).get(inventoryId);
        if (saved && !sameEmployeeId(saved.employeeId, employee.employeeId)) {
          row.ContactNumber = null;
          row.CnicNumber = null;
          row.PersonalEmail = null;
        }
      }
      unwrap(await db().from(T.laptopEmployees).upsert(row, { onConflict: "InventoryId" }));
    },
  };
}
