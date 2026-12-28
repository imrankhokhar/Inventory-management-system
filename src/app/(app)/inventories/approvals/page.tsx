import Link from "next/link";
import { db, unwrap } from "@/lib/supabase";
import { requirePermission } from "@/lib/permissions";
import {
  CHANGE_REQUEST_COLUMNS,
  INVENTORY_COLUMNS,
  T,
  toChangeRequest,
  toInventory,
  uniqueIds,
} from "@/lib/tables";
import { namesByIds } from "@/lib/queries";

type PendingRequest = {
  id: string;
  inventoryId: string;
  currentStatus: string;
  requestedStatus: string;
  currentCondition: string;
  requestedCondition: string;
  createdAt: string;
  requestedBy: { name: string } | null;
  inventory: {
    name: string;
    sku: string;
    imageUrl: string | null;
    department: { name: string } | null;
    category: { name: string } | null;
  } | null;
};
import {
  approveInventoryChange,
  rejectInventoryChange,
} from "@/app/actions/inventory";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  conditionBadgeClass,
  requestedOutcome,
  statusBadgeClass,
} from "@/lib/inventory-meta";
import { InventoryThumb } from "@/components/inventory/InventoryThumb";

export default async function InventoryApprovalsPage() {
  await requirePermission("inventory.approve");

  const pending = unwrap<Record<string, unknown>[]>(
    await db()
      .from(T.changeRequests)
      .select(CHANGE_REQUEST_COLUMNS)
      .eq("ReviewStatus", "pending")
      .order("created_at", { ascending: true })
  ).map(toChangeRequest);

  const inventoryIds = uniqueIds(pending.map((r) => r.inventoryId));
  const items =
    inventoryIds.length > 0
      ? unwrap<Record<string, unknown>[]>(
          await db().from(T.inventories).select(INVENTORY_COLUMNS).in("id", inventoryIds)
        ).map(toInventory)
      : [];
  const itemById = new Map(items.map((item) => [item.id, item]));

  const [userNames, departmentNames, categoryNames] = await Promise.all([
    namesByIds(T.users, pending.map((r) => r.requestedById)),
    namesByIds(T.departments, items.map((i) => i.departmentId)),
    namesByIds(T.categories, items.map((i) => i.categoryId)),
  ]);

  const named = (map: Map<string, string>, id: string | null) =>
    id && map.has(id) ? { name: map.get(id)! } : null;

  const rows: PendingRequest[] = pending.map((r) => {
    const item = itemById.get(r.inventoryId);
    const outcome = item ? requestedOutcome(r, item) : null;
    return {
      id: r.id,
      inventoryId: r.inventoryId,
      currentStatus: item?.status ?? r.currentStatus,
      requestedStatus: outcome?.status ?? r.requestedStatus,
      currentCondition: item?.condition ?? r.currentCondition,
      requestedCondition: outcome?.condition ?? r.requestedCondition,
      createdAt: r.createdAt,
      requestedBy: named(userNames, r.requestedById),
      inventory: item
        ? {
            name: item.name,
            sku: item.sku,
            imageUrl: item.imageUrl,
            department: named(departmentNames, item.departmentId),
            category: named(categoryNames, item.categoryId),
          }
        : null,
    };
  });

  const requests = rows
    .filter((row) => row.inventory)
    .map((row) => ({
      ...row,
      inventory: row.inventory!,
      requestedBy: row.requestedBy ?? { name: "Unknown user" },
      createdAt: new Date(row.createdAt),
    }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Approvals"
        title="Inventory Change Approvals"
        description="Status and condition changes stay pending until an admin approves them."
      />

      <div className="surface-card overflow-hidden rounded-3xl">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50/80 text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-medium">Item</th>
                <th className="px-5 py-3.5 font-medium">Requested by</th>
                <th className="px-5 py-3.5 font-medium">Status</th>
                <th className="px-5 py-3.5 font-medium">Condition</th>
                <th className="px-5 py-3.5 font-medium">Requested</th>
                <th className="px-5 py-3.5 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-slate-500"
                  >
                    No pending status or condition changes.
                  </td>
                </tr>
              ) : (
                requests.map((request) => (
                  <tr
                    key={request.id}
                    className="border-t border-slate-100/80 align-top"
                  >
                    <td className="px-5 py-4">
                      <div className="mb-2">
                        <InventoryThumb
                          src={request.inventory.imageUrl}
                          alt={request.inventory.name}
                          size="md"
                        />
                      </div>
                      <p className="font-medium text-slate-900">
                        {request.inventory.name}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-teal-700">
                        {request.inventory.sku}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {request.inventory.department?.name ?? "No department"}
                        {request.inventory.category
                          ? ` · ${request.inventory.category.name}`
                          : ""}
                      </p>
                      <Link
                        href={`/inventories/${request.inventoryId}/edit`}
                        className="mt-2 inline-block text-xs font-medium text-teal-700 hover:text-teal-800"
                      >
                        Open item
                      </Link>
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      <p>{request.requestedBy.name}</p>
                      <p className="text-xs text-slate-400">
                        {request.createdAt.toLocaleString()}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-col gap-1.5">
                        <span
                          className={`inline-flex w-fit rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(request.currentStatus)}`}
                        >
                          {request.currentStatus}
                        </span>
                        <span className="text-xs text-slate-400">to</span>
                        <span
                          className={`inline-flex w-fit rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(request.requestedStatus)}`}
                        >
                          {request.requestedStatus}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-col gap-1.5">
                        <span
                          className={`inline-flex w-fit rounded-full px-2.5 py-0.5 text-xs font-medium ${conditionBadgeClass(request.currentCondition)}`}
                        >
                          {request.currentCondition}
                        </span>
                        <span className="text-xs text-slate-400">to</span>
                        <span
                          className={`inline-flex w-fit rounded-full px-2.5 py-0.5 text-xs font-medium ${conditionBadgeClass(request.requestedCondition)}`}
                        >
                          {request.requestedCondition}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-500">
                      {request.createdAt.toLocaleDateString()}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <form
                          action={approveInventoryChange.bind(null, request.id)}
                        >
                          <button
                            type="submit"
                            className="rounded-xl bg-teal-600 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                          >
                            Approve
                          </button>
                        </form>
                        <form
                          action={rejectInventoryChange.bind(null, request.id)}
                        >
                          <button
                            type="submit"
                            className="rounded-xl border border-red-100 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                          >
                            Reject
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
