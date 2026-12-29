import Link from "next/link";
import { T } from "@/lib/tables";
import { countBy, listCategories } from "@/lib/queries";
import { requirePermission, hasPermission } from "@/lib/permissions";
import { deleteCategory } from "@/app/actions/categories";
import { PageHeader } from "@/components/layout/PageHeader";
import { CategoriesManager } from "@/components/settings/CategoriesManager";

export default async function CategoriesSettingsPage() {
  const session = await requirePermission("settings.view");
  const [categories, itemCounts] = await Promise.all([
    listCategories(),
    countBy(T.inventories, "CategoryId"),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        icon="categories"
        title="Categories"
        description="Create and manage categories used by inventory items."
        actions={
          <Link
            href="/settings"
            className="btn btn-soft"
          >
            Back to settings
          </Link>
        }
      />
      <CategoriesManager
        categories={categories.map((category) => ({
          id: category.id,
          name: category.name,
          description: category.description,
          inventoryCount: itemCounts.get(category.id) ?? 0,
        }))}
        canManage={hasPermission(session.user.permissions, "categories.manage")}
        deleteCategoryAction={deleteCategory}
      />
    </div>
  );
}
