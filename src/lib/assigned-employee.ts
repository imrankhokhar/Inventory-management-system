// The "Assigned Employee" section of laptops: its fields and rules, shared by
// the form and the server.
import { guessEquipmentType } from "@/lib/equipment";
import { emailError } from "@/lib/validation";

/** Needed to view or edit the contact number, CNIC number and personal email. */
export const EMPLOYEE_PRIVATE = "employees.private";

/** What everyone who can see the item may see. */
export type PublicEmployee = {
  employeeId: string;
  employeeName: string;
  officialEmail: string;
};
export type PrivateEmployee = {
  contactNumber: string;
  cnicNumber: string;
  personalEmail: string;
};
/** The private part is missing for people who may not see it. */
export type AssignedEmployee = PublicEmployee & Partial<PrivateEmployee>;

type EmployeeField = {
  name: keyof PublicEmployee | keyof PrivateEmployee;
  label: string;
  type: "text" | "tel" | "email";
  private: boolean;
  optional?: boolean;
  placeholder?: string;
  maxLength: number;
};

export const EMPLOYEE_FIELDS: EmployeeField[] = [
  { name: "employeeId", label: "Employee ID", type: "text", private: false, placeholder: "e.g. EMP-0012", maxLength: 40 },
  { name: "employeeName", label: "Employee Name", type: "text", private: false, maxLength: 100 },
  { name: "contactNumber", label: "Contact Number", type: "tel", private: true, placeholder: "e.g. 0300-1234567", maxLength: 25 },
  { name: "cnicNumber", label: "CNIC Number", type: "text", private: true, placeholder: "e.g. 35202-1234567-1", maxLength: 20 },
  { name: "personalEmail", label: "Personal Email", type: "email", private: true, placeholder: "name@example.com", maxLength: 254 },
  { name: "officialEmail", label: "Official Email", type: "email", private: false, optional: true, placeholder: "name@company.com", maxLength: 254 },
];

/** Only laptops have this section. Without a type, the category decides. */
export function isLaptop(type: string | undefined, categoryName: string) {
  return (type || guessEquipmentType(categoryName)) === "Laptop";
}

/** Hides every digit except the last four: "•••••-••••567-1". */
export function maskNumber(value: string) {
  let hidden = value.replace(/\D/g, "").length - 4;
  return value.replace(/\d/g, (digit) => (hidden-- > 0 ? "•" : digit));
}

export function sameEmployeeId(a: string, b: string) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/** "3520212345671" as "35202-1234567-1", or null if it isn't 13 digits. */
export function tidyCnic(value: string) {
  const cnic = value.replace(/[\s-]/g, "");
  if (!/^\d{13}$/.test(cnic)) return null;
  return `${cnic.slice(0, 5)}-${cnic.slice(5, 12)}-${cnic.slice(12)}`;
}

/**
 * Checks and tidies the section. Leaving every field empty means nobody has the
 * laptop. Someone who can't see the private fields is never asked for them.
 */
export function checkEmployee(
  input: AssignedEmployee,
  canSeePrivate: boolean
): { error: string } | { employee: AssignedEmployee | null } {
  const fields = EMPLOYEE_FIELDS.filter((field) => canSeePrivate || !field.private);
  const employee: AssignedEmployee = { employeeId: "", employeeName: "", officialEmail: "" };
  for (const { name } of fields) employee[name] = (input[name] ?? "").trim();

  if (fields.every(({ name }) => !employee[name])) return { employee: null };

  for (const { name, label, optional, maxLength, type } of fields) {
    const value = employee[name] ?? "";
    if (!value) {
      if (optional) continue;
      return { error: `${label} is required when the laptop is assigned to an employee.` };
    }
    if (value.length > maxLength) return { error: `${label} is too long.` };
    if (type === "email" && emailError(value)) return { error: `${label}: ${emailError(value)}` };
  }

  if (canSeePrivate) {
    const phone = employee.contactNumber ?? "";
    const phoneDigits = phone.replace(/\D/g, "").length;
    if (!/^\+?[\d\s()-]+$/.test(phone) || phoneDigits < 7 || phoneDigits > 15) {
      return { error: "Contact Number: enter a valid phone number, like 0300-1234567." };
    }
    const cnic = tidyCnic(employee.cnicNumber ?? "");
    if (!cnic) {
      return { error: "CNIC Number needs 13 digits, like 35202-1234567-1." };
    }
    employee.cnicNumber = cnic;
  }
  return { employee };
}
