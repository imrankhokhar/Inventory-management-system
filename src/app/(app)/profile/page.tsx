import { requireAuth } from "@/lib/permissions";
import { PageHeader } from "@/components/layout/PageHeader";
import { ProfilePanel } from "@/components/profile/ProfilePanel";
import { ThemePicker } from "@/components/theme/ThemePicker";
import { ColorSchemePicker } from "@/components/theme/ColorSchemePicker";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const session = await requireAuth();
  const params = await searchParams;
  const tab = params.tab === "password" ? "password" : "profile";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Your profile"
        description="Update your display name, password, appearance, and color scheme."
      />
      <ProfilePanel
        name={session.user.name ?? ""}
        email={session.user.email ?? ""}
        roleName={session.user.roleName}
        initialTab={tab}
      />
      <section className="surface-card rounded-3xl p-6">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          Theme
        </h2>
        <p className="mt-1 mb-5 text-sm text-slate-500 dark:text-slate-400">
          Choose System, Light, or Dark for this browser.
        </p>
        <ThemePicker />
      </section>
      <section className="surface-card rounded-3xl p-6">
        <ColorSchemePicker />
      </section>
    </div>
  );
}
