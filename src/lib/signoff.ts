// Who approved, received, returned and collected a laptop: the fields and
// rules, shared by the form and the server.
import { sameEmployeeId, tidyCnic } from "@/lib/assigned-employee";

export type SignoffRole = "approved" | "received" | "returned" | "collected";

export type Signoff = {
  name: string;
  employeeId: string;
  designation: string;
  /** Like "2024-03-21", or empty. */
  date: string;
  via: string;
  /** Private. Missing for people who may not see it. */
  cnic?: string;
  /** Private. A small PNG or JPEG as a data URL. */
  signature?: string;
};
export type Signoffs = Partial<Record<SignoffRole, Signoff>>;

type SignoffField = {
  name: keyof Signoff;
  label: string;
  type: "text" | "date" | "signature";
  maxLength: number;
  private?: boolean;
  placeholder?: string;
};

const NAME: SignoffField = { name: "name", label: "Name", type: "text", maxLength: 100 };
const CODE: SignoffField = { name: "employeeId", label: "Employee ID", type: "text", maxLength: 40, placeholder: "e.g. EMP-0012" };
const DATE: SignoffField = { name: "date", label: "Date", type: "date", maxLength: 10 };
const CNIC: SignoffField = { name: "cnic", label: "CNIC", type: "text", maxLength: 20, private: true, placeholder: "e.g. 35202-1234567-1" };
const SIGNATURE: SignoffField = { name: "signature", label: "Signature", type: "signature", maxLength: 200_000, private: true };
const via = (label: string): SignoffField => ({ name: "via", label, type: "text", maxLength: 100, placeholder: "e.g. By hand, courier" });

export const SIGNOFF_ROLES: { role: SignoffRole; title: string; fields: SignoffField[] }[] = [
  { role: "approved", title: "Approved By", fields: [NAME, CODE, DATE, SIGNATURE] },
  { role: "received", title: "Received By", fields: [NAME, CODE, DATE, SIGNATURE] },
  { role: "returned", title: "Returned By", fields: [NAME, CODE, CNIC, DATE, via("Returned via"), SIGNATURE] },
  {
    role: "collected",
    title: "Collected By",
    fields: [
      NAME,
      CODE,
      CNIC,
      { name: "designation", label: "Designation", type: "text", maxLength: 100 },
      DATE,
      via("Collected via"),
      SIGNATURE,
    ],
  },
];

export const EMPTY_SIGNOFF: Signoff = { name: "", employeeId: "", designation: "", date: "", via: "" };

export const signoffInput = (role: SignoffRole, field: keyof Signoff) => `signoff.${role}.${field}`;

/** Another person must never get the first one's CNIC and signature. */
export function samePerson(a: Signoff, b: Signoff) {
  return a.employeeId.trim() && b.employeeId.trim()
    ? sameEmployeeId(a.employeeId, b.employeeId)
    : a.name.trim().toLowerCase() === b.name.trim().toLowerCase();
}

export function showDate(date: string) {
  if (!date) return "";
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function isDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
}

/** Checks and tidies one person. Null when every field is empty. */
export function checkSignoff(
  role: SignoffRole,
  input: Signoff,
  canSeePrivate: boolean
): { error: string } | { signoff: Signoff | null } {
  const { title, fields } = SIGNOFF_ROLES.find((entry) => entry.role === role)!;
  const allowed = fields.filter((field) => canSeePrivate || !field.private);
  const signoff: Signoff = { ...EMPTY_SIGNOFF };
  for (const { name } of allowed) signoff[name] = (input[name] ?? "").trim();

  if (allowed.every(({ name }) => !signoff[name])) return { signoff: null };
  if (!signoff.name) return { error: `${title}: enter the name.` };

  for (const { name, label, type, maxLength } of allowed) {
    const value = signoff[name];
    if (!value) continue;
    if (value.length > maxLength) return { error: `${title}: ${label} is too long.` };
    if (type === "date" && !isDate(value)) return { error: `${title}: enter a valid date.` };
    if (type === "signature" && !/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)) {
      return { error: `${title}: the signature could not be read. Please sign again.` };
    }
  }
  if (signoff.cnic) {
    const cnic = tidyCnic(signoff.cnic);
    if (!cnic) return { error: `${title}: CNIC needs 13 digits, like 35202-1234567-1.` };
    signoff.cnic = cnic;
  }
  return { signoff };
}
