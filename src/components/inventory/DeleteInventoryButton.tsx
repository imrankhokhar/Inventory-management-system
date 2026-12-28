"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteInventory } from "@/app/actions/inventory";

type DeleteInventoryButtonProps = {
  id: string;
  name: string;
  sku: string;
};

export function DeleteInventoryButton({ id, name, sku }: DeleteInventoryButtonProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    if (
      !confirm(
        `Delete "${name}" (${sku})? Its photo and change requests will be deleted too. This cannot be undone.`
      )
    ) {
      return;
    }

    startTransition(async () => {
      try {
        await deleteInventory(id);
      } catch {
        alert(`Could not delete "${name}". Please try again.`);
      }
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={pending}
      className="rounded-xl border border-red-100 p-2 text-red-600 hover:bg-red-50 disabled:opacity-60"
      title="Delete"
    >
      <Trash2 className="h-4 w-4" />
    </button>
  );
}
