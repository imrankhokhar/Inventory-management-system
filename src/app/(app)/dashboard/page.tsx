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
      tone: "from-teal-500/15 to-cyan-500/5",
    },
    {
      label: "Users",
      value: userCount,
      icon: Users,
      href: "/users",
      tone: "from-sky-500/15 to-blue-500/5",
    },
    {
      label: "Categories",
      value: categoryCount,
      icon: Tags,
      href: "/settings/categories",
      tone: "from-emerald-500/15 to-teal-500/5",
    },
    {
      label: "Low Stock (≤5)",
      value: lowStock,
      icon: AlertTriangle,
      href: "/inventories",
      tone: "from-amber-500/15 to-orange-500/5",
    },
    ...(canApprove
      ? [
          {
            label: "Pending Approvals",
            value: pendingApprovals,
            icon: ClipboardCheck,
            href: "/inventories/approvals",
            tone: "from-amber-500/15 to-orange-500/5",
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        description="A clear snapshot of inventory health, people, and recent stock activity."
        actions={
          <Link
            href="/inventories/new"
            className="inline-flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-2.5 text-sm font-medium text-white ring-1 ring-white/20 transition hover:bg-white/15"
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
              className="surface-card group relative overflow-hidden rounded-3xl p-5 transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              <div
                className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${stat.tone} opacity-80`}
              />
              <div className="relative flex items-center justify-between">
                <p className="text-sm text-slate-600">{stat.label}</p>
                <span className="rounded-xl bg-white/80 p-2 text-teal-700 shadow-sm">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="relative mt-4 font-display text-3xl font-semibold text-slate-900">
                {stat.value}
              </p>
            </Link>
          );
        })}
      </div>

      <section className="surface-card overflow-hidden rounded-3xl">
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
            <thead className="bg-slate-50/80 text-slate-500">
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
                    <td className="px-5 py-3.5 font-mono text-xs text-teal-700">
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
