"use client";

import { Lock } from "lucide-react";
import { SignatureField } from "@/components/inventory/SignatureField";
import {
  EMPTY_SIGNOFF,
  SIGNOFF_ROLES,
  samePerson,
  signoffInput,
  type Signoff,
  type SignoffRole,
  type Signoffs,
} from "@/lib/signoff";

type SignoffFieldsProps = {
  values: Signoffs;
  onChange: (values: Signoffs) => void;
  /** Whether this person may see and edit the CNIC and signatures. */
  canSeePrivate: boolean;
  saved: Signoffs;
};

const SECTIONS: { title: string; description: string; roles: SignoffRole[] }[] = [
  {
    title: "Handover",
    description: "Who approved this laptop and who received it.",
    roles: ["approved", "received"],
  },
  {
    title: "Equipment surrender",
    description: "Fill this in when the laptop is given back.",
    roles: ["returned", "collected"],
  },
];

/** Approved, received, returned and collected by. Every part can stay empty. */
export function SignoffFields({ values, onChange, canSeePrivate, saved }: SignoffFieldsProps) {
  return SECTIONS.map((section) => (
    <div
      key={section.title}
      className="space-y-5 rounded-[22px] border-2 border-slate-200 p-4 sm:p-5"
    >
      <div>
        <h2 className="text-base font-semibold text-slate-900">{section.title}</h2>
        <p className="mt-1 text-sm text-slate-500">{section.description}</p>
      </div>

      {SIGNOFF_ROLES.filter(({ role }) => section.roles.includes(role)).map(
        ({ role, title, fields }) => {
          const person: Signoff = values[role] ?? EMPTY_SIGNOFF;
          const before = saved[role];
          const filled = fields.some(({ name }) => person[name]?.trim());
          const set = (name: keyof Signoff, value: string) =>
            onChange({ ...values, [role]: { ...person, [name]: value } });

          return (
            <fieldset key={role} className="border-t-2 border-slate-200 pt-4">
              <legend className="pr-3 text-sm font-semibold text-slate-900">{title}</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                {fields.map((field) => {
                  const id = `signoff-${role}-${field.name}`;
                  const locked = field.private && !canSeePrivate;
                  const wide = field.type === "signature" && !locked;
                  return (
                    <div key={field.name} className={wide ? "sm:col-span-2" : undefined}>
                      {wide ? (
                        <p className="mb-1.5 text-sm font-medium text-slate-700">{field.label}</p>
                      ) : (
                        <label
                          htmlFor={id}
                          className="mb-1.5 block text-sm font-medium text-slate-700"
                        >
                          {field.label}
                        </label>
                      )}
                      {locked ? (
                        <input id={id} disabled readOnly value="Hidden" className="field" />
                      ) : field.type === "signature" ? (
                        <SignatureField
                          id={id}
                          name={signoffInput(role, field.name)}
                          person={person.name || title}
                          value={person.signature ?? ""}
                          onChange={(value) => set("signature", value)}
                        />
                      ) : (
                        <input
                          id={id}
                          name={signoffInput(role, field.name)}
                          type={field.type}
                          value={person[field.name] ?? ""}
                          onChange={(event) => set(field.name, event.target.value)}
                          required={field.name === "name" && filled}
                          maxLength={field.type === "date" ? undefined : field.maxLength}
                          max={field.type === "date" ? "9999-12-31" : undefined}
                          autoComplete="off"
                          placeholder={field.placeholder}
                          className="field"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
              {!canSeePrivate && before && !samePerson(before, person) && (
                <p className="alert alert-warn mt-3">
                  This is a different person, so saving also removes the hidden CNIC and signature.
                </p>
              )}
            </fieldset>
          );
        }
      )}

      {!canSeePrivate && (
        <p className="flex items-start gap-2 text-sm text-slate-500">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          Your role can&apos;t view or edit the hidden fields. Someone with the &quot;Employee
          Private Details&quot; permission can.
        </p>
      )}
    </div>
  ));
}
