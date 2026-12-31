"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Cpu, Eye, Info, Mouse, Pencil, X } from "lucide-react";
import { AssignedEmployeeCard } from "@/components/inventory/AssignedEmployeeCard";
import { DetailCard, DetailRow } from "@/components/inventory/DetailCard";
import { SignoffCards } from "@/components/inventory/SignoffCards";
import { InventoryThumb } from "@/components/inventory/InventoryThumb";
import type { AssignedEmployee } from "@/lib/assigned-employee";
import type { Signoffs } from "@/lib/signoff";
import { isHandoverDetail, type EquipmentSpecs } from "@/lib/equipment";
import { conditionBadgeClass, statusBadgeClass } from "@/lib/inventory-meta";

type ViewInventoryButtonProps = {
  item: {
    id: string;
    sku: string;
    name: string;
    description: string | null;
    note: string | null;
    quantity: number;
    status: string;
    condition: string;
    imageUrl: string | null;
    specs: EquipmentSpecs | null;
    category?: string;
    department?: string;
    changedBy?: string;
  };
  employee?: AssignedEmployee;
  signoffs?: Signoffs;
  canSeePrivate: boolean;
  canEdit: boolean;
};

/** Opens a window with everything about one item. */
export function ViewInventoryButton(props: ViewInventoryButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn btn-soft btn-sm"
        aria-haspopup="dialog"
        aria-label={`View ${props.item.name}`}
      >
        <Eye className="h-4 w-4" />
        View
      </button>
      {/* Removed when closed, which also hides any numbers shown in full. */}
      {open && <ItemWindow {...props} onClose={() => setOpen(false)} />}
    </>
  );
}

function ItemWindow({
  item,
  employee,
  signoffs,
  canSeePrivate,
  canEdit,
  onClose,
}: ViewInventoryButtonProps & { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const close = () => dialogRef.current?.close();
  const titleId = `item-${item.id}`;
  const details = item.specs?.details ?? [];
  const handover = details.filter(({ label }) => isHandoverDetail(label));
  const equipment = details.filter(({ label }) => !isHandoverDetail(label));
  const badge = "inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      // Only a click outside the window lands on the dialog itself.
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(46rem,calc(100vw-2rem))] overflow-hidden rounded-[32px] bg-[var(--panel)] text-left text-[var(--ink)] shadow-[0_28px_70px_rgba(0,0,0,0.35)] backdrop:bg-black/45"
    >
      <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
        <header className="brand-banner relative flex shrink-0 items-center gap-4 p-5 pr-16 sm:p-6 sm:pr-20">
          <InventoryThumb src={item.imageUrl} alt="" size={item.imageUrl ? "xl" : "md"} />
          <div className="min-w-0">
            <p className="font-mono text-xs">{item.sku}</p>
            <h2 id={titleId} className="mt-0.5 break-words text-xl font-semibold sm:text-2xl">
              {item.name}
            </h2>
            <div className="mt-2 flex flex-wrap gap-2">
              <span className={`${badge} ${statusBadgeClass(item.status)}`}>{item.status}</span>
              <span className={`${badge} ${conditionBadgeClass(item.condition)}`}>
                {item.condition}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="icon-btn absolute right-4 top-4 sm:right-6 sm:top-6"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 space-y-4 overflow-y-auto p-4 sm:p-6">
          <DetailCard icon={Info} tone="tone-peach" title="Overview">
            <DetailRow label="Department" value={item.department} />
            <DetailRow label="Category" value={item.category} />
            <DetailRow label="Quantity" value={item.quantity} />
            <DetailRow label="Changed by" value={item.changedBy} />
            {item.description && <DetailRow label="Description" value={item.description} wide />}
            {item.note && <DetailRow label="Note" value={item.note} wide />}
          </DetailCard>

          {employee && (
            <AssignedEmployeeCard
              inventoryId={item.id}
              employee={employee}
              canSeePrivate={canSeePrivate}
            />
          )}

          {equipment.length > 0 && (
            <DetailCard icon={Cpu} tone="tone-blue" title="Equipment details">
              {equipment.map(({ label, value }, index) => (
                <DetailRow key={index} label={label} value={value} wide={value.length > 60} />
              ))}
            </DetailCard>
          )}

          {handover.length > 0 && (
            <DetailCard icon={Mouse} tone="tone-violet" title="Accessories and labels">
              {handover.map(({ label, value }, index) => (
                <DetailRow key={index} label={label} value={value} wide={value.length > 60} />
              ))}
            </DetailCard>
          )}

          {signoffs && (
            <SignoffCards
              inventoryId={item.id}
              signoffs={signoffs}
              canSeePrivate={canSeePrivate}
            />
          )}
        </div>

        <footer className="flex shrink-0 justify-end gap-3 border-t-2 border-slate-200 px-4 py-4 sm:px-6">
          <button type="button" onClick={close} className="btn btn-soft">
            Close
          </button>
          {canEdit && (
            <Link href={`/inventories/${item.id}/edit`} className="btn btn-primary">
              <Pencil className="h-4 w-4" />
              Edit
            </Link>
          )}
        </footer>
      </div>
    </dialog>
  );
}
