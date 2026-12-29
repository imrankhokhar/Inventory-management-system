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
        icon="branding"
        title="Branding"
        description="Update the application name and logo used on login and in the menu."
        actions={
          <Link
            href="/settings"
            className="btn btn-soft"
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
