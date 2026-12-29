import Link from "next/link";
import { isAdminRoleName } from "@/lib/access";
import { requirePermission } from "@/lib/permissions";
import { getAppSettings } from "@/lib/settings";
import { PageHeader } from "@/components/layout/PageHeader";
import { ThemePicker } from "@/components/theme/ThemePicker";
import { ColorSchemePicker } from "@/components/theme/ColorSchemePicker";

export default async function ThemeSettingsPage() {
  const session = await requirePermission("settings.view");
  const isAdmin = isAdminRoleName(session.user.roleName);
  const { colorScheme } = await getAppSettings();

  return (
    <div className="space-y-6">
      <PageHeader
        icon="theme"
        title="Theme"
        description={
          isAdmin
            ? "Choose System, Light, or Dark for this browser, and the color scheme for everyone."
            : "Choose System, Light, or Dark for this browser."
        }
        actions={
          <Link
            href="/settings"
            className="btn btn-soft"
          >
            Back to settings
          </Link>
        }
      />
      <section className="surface-card p-6">
        <ThemePicker />
      </section>
      {isAdmin && (
        <section className="surface-card p-6">
          <ColorSchemePicker current={colorScheme} />
        </section>
      )}
    </div>
  );
}
