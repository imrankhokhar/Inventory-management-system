import Link from "next/link";
import { requirePermission } from "@/lib/permissions";
import { PageHeader } from "@/components/layout/PageHeader";
import { ThemePicker } from "@/components/theme/ThemePicker";
import { ColorSchemePicker } from "@/components/theme/ColorSchemePicker";

export default async function ThemeSettingsPage() {
  await requirePermission("settings.view");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Settings"
        title="Theme"
        description="Choose System, Light, or Dark, then pick one of 20 color schemes."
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
      <section className="surface-card rounded-3xl p-6">
        <ColorSchemePicker />
      </section>
    </div>
  );
}
