"use client";

import { Lock } from "lucide-react";
import {
  EMPLOYEE_FIELDS,
  sameEmployeeId,
  type AssignedEmployee,
} from "@/lib/assigned-employee";

type AssignedEmployeeFieldsProps = {
  values: AssignedEmployee;
  onChange: (values: AssignedEmployee) => void;
  /** Whether this person may see and edit the private fields. */
  canSeePrivate: boolean;
  savedEmployeeId?: string;
};

/** Who has this laptop. Leaving everything empty means nobody does. */
export function AssignedEmployeeFields({
  values,
  onChange,
  canSeePrivate,
  savedEmployeeId = "",
}: AssignedEmployeeFieldsProps) {
  const assigned = EMPLOYEE_FIELDS.some(({ name }) => values[name]?.trim());
  const clearsPrivate =
    !canSeePrivate &&
    Boolean(savedEmployeeId) &&
    !sameEmployeeId(savedEmployeeId, values.employeeId);

  return (
    <div className="space-y-4 rounded-[22px] border-2 border-slate-200 p-4 sm:p-5">
      <div>
        <h2 className="text-base font-semibold text-slate-900">Assigned Employee</h2>
        <p className="mt-1 text-sm text-slate-500">
          Who has this laptop. Leave every field empty if nobody has it.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {EMPLOYEE_FIELDS.map((field) => {
          const id = `employee-${field.name}`;
          const locked = field.private && !canSeePrivate;
          return (
            <div key={field.name}>
              <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
                {field.label}
                {field.optional && (
                  <span className="font-normal text-slate-500"> (optional)</span>
                )}
              </label>
              {locked ? (
                <input id={id} disabled value="Hidden" className="field" readOnly />
              ) : (
                <input
                  id={id}
                  name={field.name}
                  type={field.type}
                  value={values[field.name] ?? ""}
                  onChange={(event) => onChange({ ...values, [field.name]: event.target.value })}
                  required={assigned && !field.optional}
                  maxLength={field.maxLength}
                  autoComplete="off"
                  placeholder={field.placeholder}
                  className="field"
                />
              )}
            </div>
          );
        })}
      </div>

      {!canSeePrivate && (
        <p className="flex items-start gap-2 text-sm text-slate-500">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          Your role can&apos;t view or edit the hidden fields. Someone with the &quot;Employee
          Private Details&quot; permission can.
        </p>
      )}
      {clearsPrivate && (
        <p className="alert alert-warn">
          A different Employee ID means a different person, so saving also removes the hidden
          contact number, CNIC number and personal email.
        </p>
      )}
    </div>
  );
}
