import Link from "next/link";
import { requirePermission, hasPermission } from "@/lib/permissions";
import { getAppSettings } from "@/lib/settings";
import { PageHeader } from "@/components/layout/PageHeader";
import { LogoSettings } from "@/components/settings/LogoSettings";

export default async function BrandingSettingsPage() {
  const session = await requirePermission("settings.view");
  const settings = await getAppSettings();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Settings"
        title="Branding"
        description="Update the application name and logo used on login and in the menu."
        actions={
          <Link
            href="/settings"
            className="inline-flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-2.5 text-sm font-medium text-white ring-1 ring-white/20 transition hover:bg-white/15"
          >
            Back to settings
          </Link>
        }
      />
      <LogoSettings
        appName={settings.appName}
        logoUrl={settings.logoUrl}
        canManage={hasPermission(session.user.permissions, "settings.manage")}
      />
    </div>
  );
}
