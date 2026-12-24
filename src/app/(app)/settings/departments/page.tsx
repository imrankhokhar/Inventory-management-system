import Link from "next/link";
import { T } from "@/lib/tables";
import { countBy, listDepartments } from "@/lib/queries";
import { requirePermission, hasPermission } from "@/lib/permissions";
import { deleteDepartment } from "@/app/actions/departments";
import { PageHeader } from "@/components/layout/PageHeader";
import { DepartmentsManager } from "@/components/settings/DepartmentsManager";

export default async function DepartmentsSettingsPage() {
  const session = await requirePermission("settings.view");
  const [departments, itemCounts] = await Promise.all([
    listDepartments(),
    countBy(T.inventories, "DepartmentId"),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Settings"
        title="Departments"
        description="Create and manage inventory departments such as Office and Kitchen."
        actions={
          <Link
            href="/settings"
            className="inline-flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-2.5 text-sm font-medium text-white ring-1 ring-white/20 transition hover:bg-white/15"
          >
            Back to settings
          </Link>
        }
      />
      <DepartmentsManager
        departments={departments.map((department) => ({
          id: department.id,
          name: department.name,
          description: department.description,
          inventoryCount: itemCounts.get(department.id) ?? 0,
        }))}
        canManage={hasPermission(session.user.permissions, "categories.manage")}
        deleteDepartmentAction={deleteDepartment}
      />
    </div>
  );
}
