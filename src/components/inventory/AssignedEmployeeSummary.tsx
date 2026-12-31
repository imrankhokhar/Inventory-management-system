"use client";

import { Fragment, useState, useTransition } from "react";
import { Eye, EyeOff } from "lucide-react";
import { showEmployeeDetails } from "@/app/actions/inventory";
import { EMPLOYEE_FIELDS, type AssignedEmployee } from "@/lib/assigned-employee";

type AssignedEmployeeSummaryProps = {
  inventoryId: string;
  /** The contact and CNIC numbers must already be masked by the server. */
  employee: AssignedEmployee;
  canSeePrivate: boolean;
};

/** The employee in the item list. Full numbers are only fetched on request. */
export function AssignedEmployeeSummary({
  inventoryId,
  employee,
  canSeePrivate,
}: AssignedEmployeeSummaryProps) {
  const [full, setFull] = useState<AssignedEmployee | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const shown = full ?? employee;

  function toggle() {
    setError("");
    if (full) {
      setFull(null);
      return;
    }
    startTransition(async () => {
      const result = await showEmployeeDetails(inventoryId).catch(() => ({
        error: "Could not load the details. Please try again.",
        employee: undefined,
      }));
      if (result.employee) setFull(result.employee);
      else setError(result.error ?? "");
    });
  }

  return (
    <details
      className="mt-1 min-w-[220px] text-xs"
      // Closing it hides the numbers again.
      onToggle={(event) => {
        if (!event.currentTarget.open) setFull(null);
      }}
    >
      <summary className="cursor-pointer text-teal-700">
        Assigned to {employee.employeeName}
      </summary>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        {EMPLOYEE_FIELDS.map((field) => (
          <Fragment key={field.name}>
            <dt className="text-slate-500">{field.label}</dt>
            <dd className="break-words text-slate-900">
              {field.private && !canSeePrivate ? "Hidden" : shown[field.name] || "—"}
            </dd>
          </Fragment>
        ))}
      </dl>
      {canSeePrivate && (employee.contactNumber || employee.cnicNumber) && (
        <button
          type="button"
          onClick={toggle}
          disabled={pending}
          className="mt-2 inline-flex items-center gap-1.5 font-medium text-teal-700"
        >
          {full ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          {pending ? "Loading..." : full ? "Hide full numbers" : "Show full numbers"}
        </button>
      )}
      {error && <p className="mt-1 text-red-600" role="alert">{error}</p>}
    </details>
  );
}
