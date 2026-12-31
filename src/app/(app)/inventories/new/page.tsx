import { listCategories, listDepartments } from "@/lib/queries";
import { requirePermission, hasPermission } from "@/lib/permissions";
import { EMPLOYEE_PRIVATE } from "@/lib/assigned-employee";
import { InventoryForm } from "@/components/inventory/InventoryForm";
import { PageHeader } from "@/components/layout/PageHeader";

export default async function NewInventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ department?: string }>;
}) {
  const session = await requirePermission("inventory.create");
  const params = await searchParams;
  const [categoryRows, departmentRows] = await Promise.all([
    listCategories(),
    listDepartments(),
  ]);
  const categories = categoryRows.map(({ id, name }) => ({ id, name }));
  const departments = departmentRows.map(({ id, name, slug }) => ({ id, name, slug }));

  const defaultDepartment = departments.find(
    (department) =>
      department.slug === params.department || department.id === params.department
  );

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        icon={defaultDepartment?.slug === "kitchen" ? "kitchen" : "inventory"}
        title={
          defaultDepartment?.slug === "kitchen"
            ? "Add Kitchen Item"
            : "Add Inventory"
        }
        description="Create a new stock item. SKU will be assigned automatically."
      />
      <div className="surface-card p-6 md:p-8">
        <InventoryForm
          categories={categories}
          departments={departments}
          defaultDepartmentId={defaultDepartment?.id}
          canSeeEmployeePrivate={hasPermission(
            session.user.permissions,
            EMPLOYEE_PRIVATE
          )}
          canManageCategories={hasPermission(
            session.user.permissions,
            "categories.manage"
          )}
        />
      </div>
    </div>
  );
}
