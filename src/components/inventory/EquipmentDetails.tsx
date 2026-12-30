"use client";

import { Plus, Trash2 } from "lucide-react";
import {
  EQUIPMENT_FIELDS,
  EQUIPMENT_TYPES,
  type EquipmentDetail,
  type EquipmentField,
} from "@/lib/equipment";

export type EquipmentValues = {
  type: string;
  /** Values by field label. */
  values: Record<string, string>;
  /** Details the person named themselves. */
  extras: EquipmentDetail[];
};

type EquipmentDetailsProps = {
  state: EquipmentValues;
  onChange: (state: EquipmentValues) => void;
};

/** Detail fields that change with the type of equipment. */
export function EquipmentDetails({ state, onChange }: EquipmentDetailsProps) {
  const { type, values, extras } = state;
  const typeFields = EQUIPMENT_FIELDS[type] ?? [];
  // Values from another type stay visible, so changing the type loses nothing.
  const fields: EquipmentField[] = [
    ...typeFields,
    ...Object.keys(values)
      .filter((label) => !typeFields.some((field) => field.label === label))
      .map((label) => ({ label })),
  ];

  const setExtra = (index: number, change: Partial<EquipmentDetail>) =>
    onChange({
      ...state,
      extras: extras.map((extra, i) => (i === index ? { ...extra, ...change } : extra)),
    });

  const details = [
    ...fields.map(({ label }) => ({ label, value: values[label] ?? "" })),
    ...extras,
  ].filter(({ label, value }) => label.trim() && value.trim());

  return (
    <div className="space-y-4 rounded-[22px] border-2 border-slate-200 p-4 sm:p-5">
      <input type="hidden" name="specs" value={JSON.stringify({ type, details })} />
      <div>
        <h2 className="text-base font-semibold text-slate-900">Equipment details</h2>
        <p className="mt-1 text-sm text-slate-500">
          Fill in what you know. Everything here can be found from the search box.
        </p>
      </div>

      <div>
        <label htmlFor="equipment-type" className="mb-1.5 block text-sm font-medium text-slate-700">
          Equipment type
        </label>
        <select
          id="equipment-type"
          value={type}
          onChange={(event) =>
            onChange({
              ...state,
              type: event.target.value,
              values: Object.fromEntries(Object.entries(values).filter(([, value]) => value.trim())),
            })
          }
          className="field"
        >
          <option value="">Select type</option>
          {EQUIPMENT_TYPES.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>

      {fields.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map(({ label, placeholder, suggestions }) => {
            const id = `detail-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
            return (
              <div key={label}>
                <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
                  {label}
                </label>
                <input
                  id={id}
                  value={values[label] ?? ""}
                  onChange={(event) =>
                    onChange({ ...state, values: { ...values, [label]: event.target.value } })
                  }
                  maxLength={300}
                  autoComplete="off"
                  placeholder={placeholder}
                  list={suggestions && `${id}-list`}
                  className="field"
                />
                {suggestions && (
                  <datalist id={`${id}-list`}>
                    {suggestions.map((suggestion) => (
                      <option key={suggestion} value={suggestion} />
                    ))}
                  </datalist>
                )}
              </div>
            );
          })}
        </div>
      )}

      {extras.map((extra, index) => (
        <div key={index} className="flex items-center gap-2">
          <input
            value={extra.label}
            onChange={(event) => setExtra(index, { label: event.target.value })}
            required={Boolean(extra.value.trim())}
            maxLength={60}
            aria-label="Detail name"
            placeholder="Name, e.g. Keyboard layout"
            className="field min-w-0"
          />
          <input
            value={extra.value}
            onChange={(event) => setExtra(index, { value: event.target.value })}
            maxLength={300}
            aria-label="Detail value"
            placeholder="Value, e.g. US English"
            className="field min-w-0"
          />
          <button
            type="button"
            onClick={() => onChange({ ...state, extras: extras.filter((_, i) => i !== index) })}
            aria-label="Remove this detail"
            className="icon-btn icon-btn-danger"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}

      <button
        type="button"
        onClick={() => onChange({ ...state, extras: [...extras, { label: "", value: "" }] })}
        className="btn btn-soft btn-sm"
      >
        <Plus className="h-4 w-4" />
        Add another detail
      </button>
    </div>
  );
}
