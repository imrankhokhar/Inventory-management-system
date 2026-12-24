import { notFound } from "next/navigation";
import { T } from "@/lib/tables";
import {
  getInventoryById,
  listCategories,
  listDepartments,
  namesByIds,
  pendingRequestsFor,
} from "@/lib/queries";
import { requirePermission, hasPermission } from "@/lib/permissions";
import { InventoryForm } from "@/components/inventory/InventoryForm";
import { PageHeader } from "@/components/layout/PageHeader";

type Option = { id: string; name: string };

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EditInventoryPage({ params }: Props) {
  const session = await requirePermission("inventory.edit");
  const { id } = await params;

  const [inventory, categoryRows, departmentRows, pendingRequests] =
    await Promise.all([
      getInventoryById(id),
      listCategories(),
      listDepartments(),
      pendingRequestsFor([id]),
    ]);

  const categories: Option[] = categoryRows.map(({ id, name }) => ({ id, name }));
  const departments: Option[] = departmentRows.map(({ id, name }) => ({ id, name }));

  const pendingRow = pendingRequests[0] ?? null;
  const requesterNames = await namesByIds(T.users, [pendingRow?.requestedById]);
  const pendingChange = pendingRow
    ? {
        requestedStatus: pendingRow.requestedStatus,
        requestedCondition: pendingRow.requestedCondition,
        requestedBy: requesterNames.has(pendingRow.requestedById)
          ? { name: requesterNames.get(pendingRow.requestedById)! }
          : null,
      }
    : null;

  if (!inventory) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        eyebrow="Stock"
        title="Edit Inventory"
        description={`Update details for ${inventory.sku}.`}
      />
      <div className="surface-card rounded-3xl p-6 md:p-8">
        <InventoryForm
          categories={categories}
          departments={departments}
          canManageCategories={hasPermission(
            session.user.permissions,
            "categories.manage"
          )}
          canApproveChanges={hasPermission(
            session.user.permissions,
            "inventory.approve"
          )}
          pendingChange={
            pendingChange
              ? {
                  requestedStatus: pendingChange.requestedStatus,
                  requestedCondition: pendingChange.requestedCondition,
                  requestedByName: pendingChange.requestedBy?.name ?? "Unknown user",
                }
              : null
          }
          inventory={inventory}
        />
      </div>
    </div>
  );
}
