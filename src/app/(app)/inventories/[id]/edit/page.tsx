import { notFound } from "next/navigation";
import { T } from "@/lib/tables";
import {
  getInventoryById,
  listCategories,
  listDepartments,
  namesByIds,
  pendingRequestsFor,
} from "@/lib/queries";
import { requestedOutcome } from "@/lib/inventory-meta";
import { requirePermission, hasPermission } from "@/lib/permissions";
import { EMPLOYEE_PRIVATE } from "@/lib/assigned-employee";
import { employeesFor } from "@/lib/laptop-employees";
import { signoffsFor } from "@/lib/laptop-signoffs";
import { InventoryForm } from "@/components/inventory/InventoryForm";
import { PageHeader } from "@/components/layout/PageHeader";

type Option = { id: string; name: string };

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EditInventoryPage({ params }: Props) {
  const session = await requirePermission("inventory.edit");
  const { id } = await params;

  const [inventory, categoryRows, departmentRows, pendingRequests, employees, signoffs] =
    await Promise.all([
      getInventoryById(id),
      listCategories(),
      listDepartments(),
      pendingRequestsFor([id]),
      employeesFor([id], session.user.permissions),
      signoffsFor([id], session.user.permissions, true),
    ]);

  const categories: Option[] = categoryRows.map(({ id, name }) => ({ id, name }));
  const departments: Option[] = departmentRows.map(({ id, name }) => ({ id, name }));

  const pendingRow = pendingRequests[0] ?? null;
  const requesterNames = await namesByIds(T.users, [pendingRow?.requestedById]);

  if (!inventory) {
    notFound();
  }

  const outcome = pendingRow ? requestedOutcome(pendingRow, inventory) : null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        icon="inventory"
        title="Edit Inventory"
        description={`Update details for ${inventory.sku}.`}
      />
      <div className="surface-card p-6 md:p-8">
        <InventoryForm
          categories={categories}
          departments={departments}
          canSeeEmployeePrivate={hasPermission(
            session.user.permissions,
            EMPLOYEE_PRIVATE
          )}
          employee={employees.get(id) ?? null}
          signoffs={signoffs.get(id)}
          canManageCategories={hasPermission(
            session.user.permissions,
            "categories.manage"
          )}
          canApproveChanges={hasPermission(
            session.user.permissions,
            "inventory.approve"
          )}
          pendingChange={
            pendingRow && outcome
              ? {
                  requestedStatus: outcome.status,
                  requestedCondition: outcome.condition,
                  requestedByName:
                    requesterNames.get(pendingRow.requestedById) ?? "Unknown user",
                }
              : null
          }
          inventory={inventory}
        />
      </div>
    </div>
  );
}
