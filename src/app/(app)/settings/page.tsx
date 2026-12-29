import Link from "next/link";
import { ImageIcon, Building2, Tags, Palette, ArrowUpRight } from "lucide-react";
import { db, unwrapCount } from "@/lib/supabase";
import { T } from "@/lib/tables";
import { isAdminRoleName } from "@/lib/access";
import { requirePermission } from "@/lib/permissions";
import { COLOR_SCHEMES } from "@/lib/color-schemes";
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
      tone: "tone-pink",
    },
    {
      href: "/settings/departments",
      title: "Departments",
      description: "Manage office areas such as Office, Kitchen, and Store.",
      meta: `${departmentsCount} department${departmentsCount === 1 ? "" : "s"}`,
      icon: Building2,
      tone: "tone-peach",
    },
    {
      href: "/settings/categories",
      title: "Categories",
      description: "Organize inventory items into reusable categories.",
      meta: `${categoriesCount} categor${categoriesCount === 1 ? "y" : "ies"}`,
      icon: Tags,
      tone: "tone-green",
    },
    {
      href: "/settings/theme",
      title: "Theme",
      description: isAdmin
        ? "Choose appearance mode, and the color scheme for everyone."
        : "Choose appearance mode for this browser.",
      meta: isAdmin ? `System, Light, Dark + ${COLOR_SCHEMES.length} palettes` : "System, Light, Dark",
      icon: Palette,
      tone: "tone-violet",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        icon="settings"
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
              className={`surface-card tone-card group p-6 transition hover:-translate-y-0.5 ${section.tone}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="tone-icon h-14 w-14 rounded-[20px]">
                  <Icon className="h-7 w-7" strokeWidth={1.75} />
                </div>
                <ArrowUpRight className="h-5 w-5 text-[var(--tone-ink)] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </div>
              <h2 className="mt-4 font-display text-lg font-semibold text-slate-900">
                {section.title}
              </h2>
              <p className="mt-1 text-sm text-slate-600">{section.description}</p>
              <p className="mt-3 text-sm font-semibold text-[var(--tone-ink)]">
                {section.meta}
              </p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
