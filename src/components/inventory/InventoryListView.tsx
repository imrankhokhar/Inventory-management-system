import Link from "next/link";
import { Fragment, Suspense } from "react";
import { Plus, Pencil } from "lucide-react";
import { InventoryThumb } from "@/components/inventory/InventoryThumb";
import { unwrapCount } from "@/lib/supabase";
import type { InventoryRow } from "@/lib/db-types";
import { T } from "@/lib/tables";
import { inventoryQuery, loadInventory, searchInventory } from "@/lib/inventory-list";
import {
  listCategories,
  listDepartments,
  namesByIds,
  pendingRequestsFor,
} from "@/lib/queries";
import { requirePermission, hasPermission } from "@/lib/permissions";
import { EMPLOYEE_PRIVATE, isLaptop, maskNumber } from "@/lib/assigned-employee";
import { employeesFor } from "@/lib/laptop-employees";
import { AssignedEmployeeSummary } from "@/components/inventory/AssignedEmployeeSummary";
import { DeleteInventoryButton } from "@/components/inventory/DeleteInventoryButton";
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

  const canSeePrivate = hasPermission(session.user.permissions, EMPLOYEE_PRIVATE);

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

  const search = (searchParams.q ?? "").trim().slice(0, 200);
  const departmentFilter =
    kitchenOnly && kitchenDepartment
      ? kitchenDepartment.id
      : searchParams.department;

  const filter = {
    departmentId: departmentFilter,
    categoryId: searchParams.category,
    status: searchParams.status,
    condition: searchParams.condition,
    stock: searchParams.stock,
  };

  const categoryNames = new Map(categories.map((c) => [c.id, c.name]));
  const departmentNames = new Map(departments.map((d) => [d.id, d.name]));

  // A search looks through every detail of the items the filters leave.
  const found =
    search && !kitchenMissing
      ? await searchInventory(filter, search, categoryNames, departmentNames)
      : null;

  const total = kitchenMissing
    ? 0
    : (found?.length ?? unwrapCount(await inventoryQuery(filter, "id", { count: "exact", head: true })));
  const totalPages = Math.max(1, Math.ceil(total / INVENTORY_PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);
  const from = (page - 1) * INVENTORY_PAGE_SIZE;

  let pageRows: InventoryRow[] = [];
  if (found) pageRows = found.slice(from, from + INVENTORY_PAGE_SIZE);
  else if (total > 0) pageRows = await loadInventory(filter, from, INVENTORY_PAGE_SIZE);

  const laptopIds = pageRows
    .filter((item) => isLaptop(item.specs?.type, categoryNames.get(item.categoryId ?? "") ?? ""))
    .map((item) => item.id);

  const [userNames, pending, employees] = await Promise.all([
    namesByIds(
      T.users,
      pageRows.flatMap((item) => [item.createdById, item.updatedById])
    ),
    pendingRequestsFor(pageRows.map((item) => item.id)),
    employeesFor(laptopIds, session.user.permissions),
  ]);

  // Mask here, so the full numbers never reach the browser with the list.
  for (const employee of employees.values()) {
    if (employee.contactNumber) employee.contactNumber = maskNumber(employee.contactNumber);
    if (employee.cnicNumber) employee.cnicNumber = maskNumber(employee.cnicNumber);
  }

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
        icon={kitchenOnly ? "kitchen" : "inventory"}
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
              className="btn btn-primary"
            >
              <Plus className="h-4 w-4" />
              {kitchenOnly ? "Add Kitchen Item" : "Add Inventory"}
            </Link>
          ) : undefined
        }
      />

      {searchParams.pending === "1" && (
        <div className="alert alert-warn">
          Other inventory details were saved. Status and condition changes are
          waiting for admin approval.
        </div>
      )}

      {kitchenMissing && (
        <div className="alert alert-warn">
          No Kitchen department was found. In Settings → Departments, add one
          named &quot;Kitchen&quot;, or rename your kitchen department to
          &quot;Kitchen&quot;. You can change the name again afterwards.
        </div>
      )}

      <Suspense
        fallback={
          <div className="surface-card p-4 text-sm text-slate-500">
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

      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="table-head">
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
                    {search
                      ? `Nothing matches "${search}". Try fewer words, or press Reset.`
                      : "No inventories found."}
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
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-teal-700">
                      {item.sku}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900">{item.name}</p>
                      {item.description && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                          {item.description}
                        </p>
                      )}
                      {item.specs && item.specs.details.length > 0 && (
                        <details className="mt-1 min-w-[220px] text-xs">
                          <summary className="cursor-pointer text-teal-700">
                            {item.specs.details
                              .filter(({ label }) => !/^(brand|model|serial|imei|warranty)/i.test(label))
                              .slice(0, 4)
                              .map(({ value }) => value)
                              .join(", ") || "Equipment details"}
                          </summary>
                          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                            {item.specs.details.map(({ label, value }, index) => (
                              <Fragment key={index}>
                                <dt className="text-slate-500">{label}</dt>
                                <dd className="break-words text-slate-900">{value}</dd>
                              </Fragment>
                            ))}
                          </dl>
                        </details>
                      )}
                      {employees.has(item.id) && (
                        <AssignedEmployeeSummary
                          inventoryId={item.id}
                          employee={employees.get(item.id)!}
                          canSeePrivate={canSeePrivate}
                        />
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
                        className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${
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
                        className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(item.status)}`}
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
                        className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${conditionBadgeClass(item.condition)}`}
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
                              className="icon-btn"
                              title="Edit"
                              aria-label={`Edit ${item.name}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Link>
                          )}
                          {canDelete && (
                            <DeleteInventoryButton
                              id={item.id}
                              name={item.name}
                              sku={item.sku}
                            />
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
