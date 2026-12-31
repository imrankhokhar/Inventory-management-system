"use client";

import { useState, useTransition } from "react";
import { Eye, EyeOff, PackageCheck, Undo2 } from "lucide-react";
import { showSignoffDetails } from "@/app/actions/inventory";
import { DetailCard, DetailRow } from "@/components/inventory/DetailCard";
import { SIGNOFF_ROLES, showDate, type Signoffs } from "@/lib/signoff";

type SignoffCardsProps = {
  inventoryId: string;
  /** Without signatures, and with CNIC numbers already masked by the server. */
  signoffs: Signoffs;
  canSeePrivate: boolean;
};

/** One card per person. CNIC numbers and signatures are only fetched on request. */
export function SignoffCards({ inventoryId, signoffs, canSeePrivate }: SignoffCardsProps) {
  const [full, setFull] = useState<Signoffs | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function toggle() {
    setError("");
    if (full) {
      setFull(null);
      return;
    }
    startTransition(async () => {
      const result = await showSignoffDetails(inventoryId).catch(() => ({
        error: "Could not load the details. Please try again.",
        signoffs: undefined,
      }));
      if (result.signoffs) setFull(result.signoffs);
      else setError(result.error ?? "");
    });
  }

  return SIGNOFF_ROLES.filter(({ role }) => signoffs[role]).map(({ role, title, fields }) => {
    const surrender = role === "returned" || role === "collected";
    const person = full?.[role] ?? signoffs[role]!;
    return (
      <DetailCard
        key={role}
        icon={surrender ? Undo2 : PackageCheck}
        tone={surrender ? "tone-peach" : "tone-green"}
        title={title}
        action={
          canSeePrivate ? (
            <button
              type="button"
              onClick={toggle}
              disabled={pending}
              className="btn btn-soft btn-sm"
            >
              {full ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {pending ? "Loading..." : full ? "Hide private details" : "Show private details"}
            </button>
          ) : undefined
        }
      >
        {fields.map((field) => {
          if (field.type === "signature" && full && person.signature) {
            return (
              <div key={field.name} className="sm:col-span-2">
                <dt className="text-xs text-slate-600">{field.label}</dt>
                <dd className="mt-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={person.signature}
                    alt={`Signature of ${person.name}`}
                    className="aspect-[3/1] w-full max-w-xs rounded-[14px] bg-[#ffffff] object-contain"
                  />
                </dd>
              </div>
            );
          }
          let value = person[field.name];
          if (field.private && !canSeePrivate) value = "Hidden";
          else if (field.type === "signature") value = full ? "Not signed" : "Hidden";
          else if (field.type === "date") value = showDate(person.date);
          return <DetailRow key={field.name} label={field.label} value={value} />;
        })}
        {error && (
          <p className="text-sm text-red-600 sm:col-span-2" role="alert">
            {error}
          </p>
        )}
      </DetailCard>
    );
  });
}
