"use client";

import { useState, useTransition } from "react";
import { Eye, EyeOff, UserRound } from "lucide-react";
import { showEmployeeDetails } from "@/app/actions/inventory";
import { DetailCard, DetailRow } from "@/components/inventory/DetailCard";
import { EMPLOYEE_FIELDS, type AssignedEmployee } from "@/lib/assigned-employee";

type AssignedEmployeeCardProps = {
  inventoryId: string;
  /** The contact and CNIC numbers must already be masked by the server. */
  employee: AssignedEmployee;
  canSeePrivate: boolean;
};

/** Who has the laptop. Full numbers are only fetched on request. */
export function AssignedEmployeeCard({
  inventoryId,
  employee,
  canSeePrivate,
}: AssignedEmployeeCardProps) {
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
    <DetailCard
      icon={UserRound}
      tone="tone-pink"
      title="Assigned Employee"
      action={
        canSeePrivate && (employee.contactNumber || employee.cnicNumber) ? (
          <button type="button" onClick={toggle} disabled={pending} className="btn btn-soft btn-sm">
            {full ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {pending ? "Loading..." : full ? "Hide full numbers" : "Show full numbers"}
          </button>
        ) : undefined
      }
    >
      {EMPLOYEE_FIELDS.map((field) => (
        <DetailRow
          key={field.name}
          label={field.label}
          value={field.private && !canSeePrivate ? "Hidden" : shown[field.name]}
        />
      ))}
      {error && (
        <p className="text-sm text-red-600 sm:col-span-2" role="alert">
          {error}
        </p>
      )}
    </DetailCard>
  );
}
