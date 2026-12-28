"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  UtensilsCrossed,
  Users,
  Shield,
  Settings,
  ClipboardCheck,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, permission: "dashboard.view" },
  { href: "/inventories", label: "Inventories", icon: Package, permission: "inventory.view" },
  { href: "/inventories/kitchen", label: "Kitchen Inventory", icon: UtensilsCrossed, permission: "inventory.view" },
  { href: "/inventories/approvals", label: "Approvals", icon: ClipboardCheck, permission: "inventory.approve" },
  { href: "/users", label: "Users", icon: Users, permission: "users.view" },
  { href: "/roles", label: "Roles & Permissions", icon: Shield, permission: "roles.view" },
  { href: "/settings", label: "Settings", icon: Settings, permission: "settings.view" },
];

type SidebarProps = {
  permissions: string[];
  userName: string;
  roleName: string;
  logoUrl?: string | null;
  appName: string;
  onNavigate?: () => void;
};

export function Sidebar({
  permissions,
  userName,
  roleName,
  logoUrl,
  appName,
  onNavigate,
}: SidebarProps) {
  const pathname = usePathname();

  const visibleItems = navItems.filter((item) =>
    permissions.includes(item.permission)
  );

  return (
    <aside className="app-sidebar relative flex h-full w-full flex-col overflow-hidden border-r border-white/5 text-slate-100">
      <div className="app-sidebar-glow pointer-events-none absolute inset-0" />
      <div className="relative border-b border-white/10 px-5 py-6">
        <BrandLogo
          logoUrl={logoUrl}
          appName={appName}
          size="md"
          inverted
        />
      </div>

      <nav className="relative min-h-0 flex-1 space-y-1.5 overflow-y-auto px-3 py-5">
        {visibleItems.map((item) => {
          const active =
            item.href === "/inventories"
              ? pathname === "/inventories" ||
                (pathname.startsWith("/inventories/") &&
                  !pathname.startsWith("/inventories/kitchen") &&
                  !pathname.startsWith("/inventories/approvals"))
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition ${
                active
                  ? "sidebar-link-active shadow-inner"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                  active
                    ? "sidebar-icon-active"
                    : "bg-white/5 text-slate-400 group-hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="relative border-t border-white/10 px-5 py-4">
        <div className="rounded-2xl bg-white/5 px-3 py-3 ring-1 ring-white/10">
          <p className="truncate text-sm font-medium text-white">{userName}</p>
          <p className="truncate text-xs text-slate-400">{roleName}</p>
        </div>
      </div>
    </aside>
  );
}
