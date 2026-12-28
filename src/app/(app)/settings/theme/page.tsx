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
        eyebrow="Settings"
        title="Theme"
        description={
          isAdmin
            ? "Choose System, Light, or Dark for this browser, and the color scheme for everyone."
            : "Choose System, Light, or Dark for this browser."
        }
        actions={
          <Link
            href="/settings"
            className="inline-flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-2.5 text-sm font-medium text-white ring-1 ring-white/20 transition hover:bg-white/15"
          >
            Back to settings
          </Link>
        }
      />
      <section className="surface-card rounded-3xl p-6">
        <ThemePicker />
      </section>
      {isAdmin && (
        <section className="surface-card rounded-3xl p-6">
          <ColorSchemePicker current={colorScheme} />
        </section>
      )}
    </div>
  );
}
