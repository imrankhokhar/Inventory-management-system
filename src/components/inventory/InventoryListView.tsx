import Link from "next/link";
import { Suspense } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { InventoryThumb } from "@/components/inventory/InventoryThumb";
import { db, unwrap, unwrapCount } from "@/lib/supabase";
import type { InventoryRow } from "@/lib/db-types";
import {
  INVENTORY_COLUMNS,
  INVENTORY_CREATED_AT,
  T,
  toInventory,
} from "@/lib/tables";
import {
  listCategories,
  listDepartments,
  namesByIds,
  pendingRequestsFor,
} from "@/lib/queries";
import { requirePermission, hasPermission } from "@/lib/permissions";
import { deleteInventory } from "@/app/actions/inventory";
import { KITCHEN_SLUG } from "@/lib/slug";
import { PageHeader } from "@/components/layout/PageHeader";
import { InventoryFilters } from "@/components/inventory/InventoryFilters";
import { InventoryPagination } from "@/components/inventory/InventoryPagination";
import {
  INVENTORY_PAGE_SIZE,
  conditionBadgeClass,
  requestedOutcome,
  statusBadgeClass,
} from "@/lib/inventory-meta";

type SearchParams = {
  q?: string;
  department?: string;
  category?: string;
  status?: string;
  condition?: string;
  stock?: string;
  page?: string;
  pending?: string;
};

type InventoryListItem = InventoryRow & {
  category: { name: string } | null;
  department: { name: string } | null;
  updatedBy: { name: string } | null;
  createdBy: { name: string } | null;
  changeRequests: {
    requestedStatus: string;
    requestedCondition: string;
    createdAt: string;
  }[];
};

type InventoryListViewProps = {
  searchParams: SearchParams;
  pathname: string;
  kitchenOnly?: boolean;
};

export async function InventoryListView({
  searchParams,
  pathname,
  kitchenOnly = false,
}: InventoryListViewProps) {
  const session = await requirePermission("inventory.view");
  const canCreate = hasPermission(session.user.permissions, "inventory.create");
  const canEdit = hasPermission(session.user.permissions, "inventory.edit");
  const canDelete = hasPermission(session.user.permissions, "inventory.delete");

  const [categoryRows, departmentRows] = await Promise.all([
    listCategories(),
    listDepartments(),
  ]);
  const categories = categoryRows.map(({ id, name }) => ({ id, name }));
  const departments = departmentRows.map(({ id, name, slug }) => ({ id, name, slug }));

  const kitchenDepartment = departments.find((d) => d.slug === KITCHEN_SLUG);
  // Without a kitchen department, show nothing rather than every item.
  const kitchenMissing = kitchenOnly && !kitchenDepartment;
  const requestedPage = Math.max(1, Number(searchParams.page) || 1);

  // Characters that would break PostgREST's `or=(...)` filter syntax.
  const search = (searchParams.q ?? "").replace(/[,()%*\\"]/g, " ").trim();
  const departmentFilter =
    kitchenOnly && kitchenDepartment
      ? kitchenDepartment.id
      : searchParams.department;

  const buildQuery = (
    columns: string,
    options?: { count?: "exact"; head?: boolean }
  ) => {
    let query = db().from(T.inventories).select(columns, options);
    if (search) {
      query = query.or(`Name.ilike.%${search}%,Sku.ilike.%${search}%`);
    }
    if (departmentFilter) query = query.eq("DepartmentId", departmentFilter);
    if (searchParams.category) query = query.eq("CategoryId", searchParams.category);
    if (searchParams.status) query = query.eq("Status", searchParams.status);
    if (searchParams.condition) query = query.eq("Condition", searchParams.condition);
    if (searchParams.stock === "low") query = query.lte("Quantity", 5);
    if (searchParams.stock === "ok") query = query.gt("Quantity", 5);
    return query;
  };

  const total = kitchenMissing
    ? 0
    : unwrapCount(await buildQuery("id", { count: "exact", head: true }));
  const totalPages = Math.max(1, Math.ceil(total / INVENTORY_PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);
  const from = (page - 1) * INVENTORY_PAGE_SIZE;

  const pageRows =
    total === 0
      ? []
      : unwrap<Record<string, unknown>[]>(
          // SKU ascending (SKU-00001, SKU-00002, ...). SKUs are zero-padded, so
          // text order matches number order. created_at breaks any ties.
          await buildQuery(INVENTORY_COLUMNS)
            .order("Sku", { ascending: true })
            .order(INVENTORY_CREATED_AT, { ascending: true })
            .range(from, from + INVENTORY_PAGE_SIZE - 1)
        ).map(toInventory);

  const categoryNames = new Map(categories.map((c) => [c.id, c.name]));
  const departmentNames = new Map(departments.map((d) => [d.id, d.name]));
  const [userNames, pending] = await Promise.all([
    namesByIds(
      T.users,
      pageRows.flatMap((item) => [item.createdById, item.updatedById])
    ),
    pendingRequestsFor(pageRows.map((item) => item.id)),
  ]);

  const named = (map: Map<string, string>, id: string | null) =>
    id && map.has(id) ? { name: map.get(id)! } : null;

  // Newest pending request per item (pendingRequestsFor is newest-first).
  const pendingByItem = new Map<string, (typeof pending)[number]>();
  for (const request of pending) {
    if (!pendingByItem.has(request.inventoryId)) {
      pendingByItem.set(request.inventoryId, request);
    }
  }

  const inventories: InventoryListItem[] = pageRows.map((item) => {
    const request = pendingByItem.get(item.id);
    const outcome = request ? requestedOutcome(request, item) : null;
    return {
      ...item,
      category: named(categoryNames, item.categoryId),
      department: named(departmentNames, item.departmentId),
      updatedBy: named(userNames, item.updatedById),
      createdBy: named(userNames, item.createdById),
      changeRequests: request && outcome
        ? [
            {
              requestedStatus: outcome.status,
              requestedCondition: outcome.condition,
              createdAt: request.createdAt,
            },
          ]
        : [],
    };
  });
  const columnCount = 10 + (canEdit || canDelete ? 1 : 0);
  const addHref = kitchenOnly
    ? "/inventories/new?department=kitchen"
    : "/inventories/new";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={kitchenOnly ? "Kitchen" : "Stock"}
        title={kitchenOnly ? "Kitchen Inventory" : "Inventories"}
        description={
          kitchenOnly
            ? "View and manage kitchen stock separately from office inventory."
            : "Track items with department, category, status, condition, and notes."
        }
        actions={
          canCreate && !kitchenMissing ? (
            <Link
              href={addHref}
              className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-lg shadow-black/10 transition hover:bg-slate-100"
            >
              <Plus className="h-4 w-4" />
              {kitchenOnly ? "Add Kitchen Item" : "Add Inventory"}
            </Link>
          ) : undefined
        }
      />

      {searchParams.pending === "1" && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Other inventory details were saved. Status and condition changes are
          waiting for admin approval.
        </div>
      )}

      {kitchenMissing && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          No Kitchen department was found. In Settings → Departments, add one
          named &quot;Kitchen&quot;, or rename your kitchen department to
          &quot;Kitchen&quot;. You can change the name again afterwards.
        </div>
      )}

      <Suspense
        fallback={
          <div className="surface-card rounded-3xl p-4 text-sm text-slate-500">
            Loading filters...
          </div>
        }
      >
        <InventoryFilters
          categories={categories}
          departments={departments}
          lockDepartmentId={kitchenOnly ? (kitchenDepartment?.id ?? "none") : undefined}
        />
      </Suspense>

      <div className="surface-card overflow-hidden rounded-3xl">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50/80 text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-medium">Photo</th>
                <th className="px-5 py-3.5 font-medium">SKU</th>
                <th className="px-5 py-3.5 font-medium">Name</th>
                <th className="px-5 py-3.5 font-medium">Department</th>
                <th className="px-5 py-3.5 font-medium">Category</th>
                <th className="px-5 py-3.5 font-medium">Quantity</th>
                <th className="px-5 py-3.5 font-medium">Status</th>
                <th className="px-5 py-3.5 font-medium">Condition</th>
                <th className="px-5 py-3.5 font-medium">Changed by</th>
                <th className="px-5 py-3.5 font-medium">Note</th>
                {(canEdit || canDelete) && (
                  <th className="px-5 py-3.5 font-medium">Actions</th>
                )}
              </tr>
            </thead>
            <tbody>
              {inventories.length === 0 ? (
                <tr>
                  <td
                    colSpan={columnCount}
                    className="px-5 py-12 text-center text-slate-500"
                  >
                    No inventories found.
                  </td>
                </tr>
              ) : (
                inventories.map((item) => (
                  <tr
                    key={item.id}
                    className="border-t border-slate-100/80 transition hover:bg-slate-50/60"
                  >
                    <td className="px-5 py-3.5">
                      <InventoryThumb src={item.imageUrl} alt={item.name} />
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-teal-700">
                      {item.sku}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900">{item.name}</p>
                      {item.description && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                          {item.description}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {item.department?.name ?? "—"}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {item.category?.name ?? "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          item.quantity <= 5
                            ? "bg-amber-50 text-amber-700 ring-1 ring-amber-100"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {item.quantity}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(item.status)}`}
                      >
                        {item.status}
                      </span>
                      {item.changeRequests[0] &&
                        item.changeRequests[0].requestedStatus !== item.status && (
                          <p className="mt-1 text-xs text-amber-700">
                            Pending: {item.changeRequests[0].requestedStatus}
                          </p>
                        )}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${conditionBadgeClass(item.condition)}`}
                      >
                        {item.condition}
                      </span>
                      {item.changeRequests[0] &&
                        item.changeRequests[0].requestedCondition !==
                          item.condition && (
                          <p className="mt-1 text-xs text-amber-700">
                            Pending: {item.changeRequests[0].requestedCondition}
                          </p>
                        )}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {item.updatedBy?.name ?? item.createdBy?.name ?? "—"}
                    </td>
                    <td className="max-w-[180px] truncate px-5 py-3.5 text-slate-500">
                      {item.note || "—"}
                    </td>
                    {(canEdit || canDelete) && (
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          {canEdit && (
                            <Link
                              href={`/inventories/${item.id}/edit`}
                              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-white"
                              title="Edit"
                            >
                              <Pencil className="h-4 w-4" />
                            </Link>
                          )}
                          {canDelete && (
                            <form
                              action={async () => {
                                "use server";
                                await deleteInventory(item.id);
                              }}
                            >
                              <button
                                type="submit"
                                className="rounded-xl border border-red-100 p-2 text-red-600 hover:bg-red-50"
                                title="Delete"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </form>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <InventoryPagination
        pathname={pathname}
        page={page}
        totalPages={totalPages}
        total={total}
        pageSize={INVENTORY_PAGE_SIZE}
        query={{
          q: searchParams.q,
          department: kitchenOnly ? undefined : searchParams.department,
          category: searchParams.category,
          status: searchParams.status,
          condition: searchParams.condition,
          stock: searchParams.stock,
        }}
      />
    </div>
  );
}
