import Link from "next/link";
import { ImageIcon, Building2, Tags, Palette, ArrowUpRight } from "lucide-react";
import { db, unwrapCount } from "@/lib/supabase";
import { T } from "@/lib/tables";
import { isAdminRoleName } from "@/lib/access";
import { requirePermission } from "@/lib/permissions";
import { getAppSettings } from "@/lib/settings";
import { PageHeader } from "@/components/layout/PageHeader";

export default async function SettingsPage() {
  const session = await requirePermission("settings.view");
  const isAdmin = isAdminRoleName(session.user.roleName);
  const settings = await getAppSettings();

  const [categoriesRes, departmentsRes] = await Promise.all([
    db().from(T.categories).select("id", { count: "exact", head: true }),
    db().from(T.departments).select("id", { count: "exact", head: true }),
  ]);
  const categoriesCount = unwrapCount(categoriesRes);
  const departmentsCount = unwrapCount(departmentsRes);

  const sections = [
    {
      href: "/settings/branding",
      title: "Branding",
      description: "Set the application name and upload the company logo.",
      meta: settings.logoUrl ? "Custom logo active" : "Default icon in use",
      icon: ImageIcon,
    },
    {
      href: "/settings/departments",
      title: "Departments",
      description: "Manage office areas such as Office, Kitchen, and Store.",
      meta: `${departmentsCount} department${departmentsCount === 1 ? "" : "s"}`,
      icon: Building2,
    },
    {
      href: "/settings/categories",
      title: "Categories",
      description: "Organize inventory items into reusable categories.",
      meta: `${categoriesCount} categor${categoriesCount === 1 ? "y" : "ies"}`,
      icon: Tags,
    },
    {
      href: "/settings/theme",
      title: "Theme",
      description: isAdmin
        ? "Choose appearance mode, and the color scheme for everyone."
        : "Choose appearance mode for this browser.",
      meta: isAdmin ? "System, Light, Dark + 20 palettes" : "System, Light, Dark",
      icon: Palette,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Configuration"
        title="Settings"
        description="Choose a section and manage each part of the system separately."
      />

      <div className="grid gap-4 md:grid-cols-2">
        {sections.map((section) => {
          const Icon = section.icon;
          return (
            <Link
              key={section.href}
              href={section.href}
              className="surface-card group rounded-3xl p-5 transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                  <Icon className="h-5 w-5" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-slate-300 transition group-hover:text-teal-600" />
              </div>
              <h2 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                {section.title}
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{section.description}</p>
              <p className="mt-3 text-xs font-medium text-teal-700 dark:text-teal-300">
                {section.meta}
              </p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
