import { requireAuth } from "@/lib/permissions";
import { getAppSettings } from "@/lib/settings";
import { Sidebar } from "@/components/layout/Sidebar";
import { ConfirmDialog } from "@/components/layout/ConfirmDialog";
import { AppHeader } from "@/components/layout/AppHeader";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, settings] = await Promise.all([
    requireAuth(),
    getAppSettings(),
  ]);

  return (
    <div className="flex min-h-screen">
      <div className="sticky top-0 hidden h-screen w-[280px] shrink-0 py-4 pl-4 md:block">
        <Sidebar
          permissions={session.user.permissions}
          userName={session.user.name ?? "User"}
          roleName={session.user.roleName}
          logoUrl={settings.logoUrl}
          appName={settings.appName}
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader
          permissions={session.user.permissions}
          logoUrl={settings.logoUrl}
          appName={settings.appName}
          userName={session.user.name ?? "User"}
          userEmail={session.user.email ?? ""}
          roleName={session.user.roleName}
        />
        <main className="page-shell flex-1 px-4 py-6 md:px-8">{children}</main>
      </div>
      <ConfirmDialog />
    </div>
  );
}
