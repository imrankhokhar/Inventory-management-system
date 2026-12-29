import Link from "next/link";
import { Package, Users, Tags, AlertTriangle, ArrowUpRight, ClipboardCheck } from "lucide-react";
import { db, unwrap, unwrapCount } from "@/lib/supabase";
import {
  INVENTORY_COLUMNS,
  INVENTORY_CREATED_AT,
  T,
  toInventory,
  uniqueIds,
} from "@/lib/tables";
import { requirePermission, hasPermission } from "@/lib/permissions";
import { PageHeader } from "@/components/layout/PageHeader";
import { InventoryThumb } from "@/components/inventory/InventoryThumb";

type RecentItem = {
  id: string;
  sku: string;
  name: string;
  quantity: number;
  imageUrl: string | null;
  category: { name: string } | null;
};

export default async function DashboardPage() {
  const session = await requirePermission("dashboard.view");
  const canApprove = hasPermission(session.user.permissions, "inventory.approve");

  const countOf = (table: string) =>
    db().from(table).select("id", { count: "exact", head: true });

  const [
    inventoryCountRes,
    userCountRes,
    categoryCountRes,
    lowStockRes,
    pendingApprovalsRes,
    recentItemsRes,
  ] = await Promise.all([
    countOf(T.inventories),
    countOf(T.users),
    countOf(T.categories),
    countOf(T.inventories).lte("Quantity", 5),
    canApprove
      ? countOf(T.changeRequests).eq("ReviewStatus", "pending")
      : Promise.resolve({ count: 0, error: null }),
    db()
      .from(T.inventories)
      .select(INVENTORY_COLUMNS)
      .order(INVENTORY_CREATED_AT, { ascending: false })
      .limit(5),
  ]);

  const inventoryCount = unwrapCount(inventoryCountRes);
  const userCount = unwrapCount(userCountRes);
  const categoryCount = unwrapCount(categoryCountRes);
  const lowStock = unwrapCount(lowStockRes);
  const pendingApprovals = unwrapCount(pendingApprovalsRes);
  const recentRows = unwrap<Record<string, unknown>[]>(recentItemsRes).map(toInventory);

  const categoryIds = uniqueIds(recentRows.map((item) => item.categoryId));
  const categoryNames = new Map<string, string>();
  if (categoryIds.length > 0) {
    const cats = unwrap<Record<string, unknown>[]>(
      await db().from(T.categories).select("id, Name").in("id", categoryIds)
    );
    for (const c of cats) categoryNames.set(String(c.id), String(c.Name ?? ""));
  }

  const recentItems: RecentItem[] = recentRows.map((item) => ({
    id: item.id,
    sku: item.sku,
    name: item.name,
    quantity: item.quantity,
    imageUrl: item.imageUrl,
    category: item.categoryId && categoryNames.has(item.categoryId)
      ? { name: categoryNames.get(item.categoryId)! }
      : null,
  }));

  const stats = [
    {
      label: "Total Inventories",
      value: inventoryCount,
      icon: Package,
      href: "/inventories",
      tone: "tone-pink",
    },
    {
      label: "Users",
      value: userCount,
      icon: Users,
      href: "/users",
      tone: "tone-blue",
    },
    {
      label: "Categories",
      value: categoryCount,
      icon: Tags,
      href: "/settings/categories",
      tone: "tone-green",
    },
    {
      label: "Low Stock (≤5)",
      value: lowStock,
      icon: AlertTriangle,
      href: "/inventories",
      tone: "tone-peach",
    },
    ...(canApprove
      ? [
          {
            label: "Pending Approvals",
            value: pendingApprovals,
            icon: ClipboardCheck,
            href: "/inventories/approvals",
            tone: "tone-violet",
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        icon="dashboard"
        title="Dashboard"
        description="A clear snapshot of inventory health, people, and recent stock activity."
        actions={
          <Link
            href="/inventories/new"
            className="btn btn-primary"
          >
            Add inventory
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        }
      />

      <div className={`grid gap-4 sm:grid-cols-2 ${canApprove ? "xl:grid-cols-5" : "xl:grid-cols-4"}`}>
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.label}
              href={stat.href}
              className={`surface-card tone-card p-5 transition hover:-translate-y-0.5 ${stat.tone}`}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-900">{stat.label}</p>
                <span className="tone-icon h-11 w-11 rounded-[16px]">
                  <Icon className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-3 font-display text-4xl font-semibold text-slate-900">
                {stat.value}
              </p>
            </Link>
          );
        })}
      </div>

      <section className="surface-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Recent Inventories
          </h2>
          <Link
            href="/inventories"
            className="text-sm font-medium text-teal-700 hover:text-teal-800"
          >
            View all
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="table-head">
              <tr>
                <th className="px-5 py-3.5 font-medium">SKU</th>
                <th className="px-5 py-3.5 font-medium">Name</th>
                <th className="px-5 py-3.5 font-medium">Category</th>
                <th className="px-5 py-3.5 font-medium">Qty</th>
              </tr>
            </thead>
            <tbody>
              {recentItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-10 text-center text-slate-500"
                  >
                    No inventory items yet.{" "}
                    <Link
                      href="/inventories/new"
                      className="font-medium text-teal-700"
                    >
                      Add one
                    </Link>
                  </td>
                </tr>
              ) : (
                recentItems.map((item) => (
                  <tr
                    key={item.id}
                    className="border-t border-slate-100/80 transition hover:bg-slate-50/60"
                  >
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-teal-700">
                      {item.sku}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <InventoryThumb src={item.imageUrl} alt={item.name} />
                        <span className="font-medium text-slate-900">
                          {item.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {item.category?.name ?? "—"}
                    </td>
                    <td className="px-5 py-3.5 text-slate-900">{item.quantity}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
