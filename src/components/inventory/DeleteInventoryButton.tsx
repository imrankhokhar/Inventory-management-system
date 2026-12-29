"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { askConfirm } from "@/components/layout/ConfirmDialog";
import { deleteInventory } from "@/app/actions/inventory";

type DeleteInventoryButtonProps = {
  id: string;
  name: string;
  sku: string;
};

export function DeleteInventoryButton({ id, name, sku }: DeleteInventoryButtonProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  async function handleDelete() {
    const confirmed = await askConfirm({
      title: `Delete "${name}"?`,
      message: `${sku}, its photo and its change requests will be deleted. This cannot be undone.`,
      confirmLabel: "Delete",
    });
    if (!confirmed) return;

    startTransition(async () => {
      try {
        await deleteInventory(id);
      } catch {
        await askConfirm({
          title: "Not deleted",
          message: `Could not delete "${name}". Please try again.`,
        });
      }
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={pending}
      className="icon-btn icon-btn-danger"
      title="Delete"
      aria-label={`Delete ${name}`}
    >
      <Trash2 className="h-4 w-4" />
    </button>
  );
}
