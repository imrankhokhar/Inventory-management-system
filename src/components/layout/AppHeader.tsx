"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { ProfileMenu } from "@/components/layout/ProfileMenu";

type AppHeaderProps = {
  permissions: string[];
  logoUrl?: string | null;
  appName: string;
  userName: string;
  userEmail: string;
  roleName: string;
};

function headerTitle(pathname: string) {
  if (pathname.startsWith("/inventories/kitchen")) return "Kitchen Inventory";
  if (pathname.startsWith("/inventories/approvals")) return "Approvals";
  if (pathname.startsWith("/inventories")) return "Inventories";
  if (pathname.startsWith("/users")) return "Users";
  if (pathname.startsWith("/roles")) return "Roles & Permissions";
  if (pathname.startsWith("/settings/branding")) return "Branding";
  if (pathname.startsWith("/settings/departments")) return "Departments";
  if (pathname.startsWith("/settings/categories")) return "Categories";
  if (pathname.startsWith("/settings/theme")) return "Theme";
  if (pathname.startsWith("/settings")) return "Settings";
  if (pathname.startsWith("/profile")) return "Profile";
  if (pathname.startsWith("/dashboard")) return "Dashboard";
  return "Workspace";
}

export function AppHeader({
  permissions,
  logoUrl,
  appName,
  userName,
  userEmail,
  roleName,
}: AppHeaderProps) {
  const pathname = usePathname();
  const title = headerTitle(pathname);

  return (
    <header className="sticky top-0 z-40 border-b border-white/60 bg-white/75 px-4 py-3.5 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/80 md:px-8">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3 md:gap-4">
          <MobileMenu
            permissions={permissions}
            userName={userName}
            roleName={roleName}
            logoUrl={logoUrl}
            appName={appName}
          />
          <Link href="/dashboard" className="shrink-0 md:hidden">
            <BrandLogo
              logoUrl={logoUrl}
              appName={appName}
              size="sm"
              showName={false}
            />
          </Link>
          <div className="min-w-0">
            <p className="app-header-name text-[11px] font-semibold uppercase tracking-[0.18em]">
              {appName}
            </p>
            <p className="truncate font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              {title}
            </p>
          </div>
        </div>
        <ProfileMenu name={userName} email={userEmail} roleName={roleName} />
      </div>
    </header>
  );
}
