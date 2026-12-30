"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bot,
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
  { tone: "tone-peach", href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, permission: "dashboard.view" },
  { tone: "tone-pink", href: "/inventories", label: "Inventories", icon: Package, permission: "inventory.view" },
  { tone: "tone-green", href: "/inventories/kitchen", label: "Kitchen Inventory", icon: UtensilsCrossed, permission: "inventory.view" },
  { tone: "tone-violet", href: "/inventories/approvals", label: "Approvals", icon: ClipboardCheck, permission: "inventory.approve" },
  { tone: "tone-blue", href: "/users", label: "Users", icon: Users, permission: "users.view" },
  { tone: "tone-peach", href: "/roles", label: "Roles & Permissions", icon: Shield, permission: "roles.view" },
  // Everyone can connect an AI model. It gets only their own permissions.
  { tone: "tone-pink", href: "/connect-ai", label: "Connect AI", icon: Bot, permission: null },
  { tone: "tone-violet", href: "/settings", label: "Settings", icon: Settings, permission: "settings.view" },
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

  const visibleItems = navItems.filter(
    ({ permission }) => permission === null || permissions.includes(permission)
  );

  return (
    <aside className="flex h-full w-full flex-col overflow-hidden rounded-[30px] bg-[var(--panel)] shadow-[0_18px_44px_var(--shadow-tint)]">
      <div className="px-5 pb-4 pt-6">
        <BrandLogo
          logoUrl={logoUrl}
          appName={appName}
          size="md"
        />
      </div>

      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-2">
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
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-[20px] p-2 text-sm font-medium transition ${item.tone} ${
                active
                  ? "bg-[image:var(--button)] text-[var(--button-ink)] shadow-[0_8px_20px_var(--shadow-tint)]"
                  : "text-[var(--ink)] hover:bg-[var(--soft)]"
              }`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] ${
                  active
                    ? "bg-[#ffffff]/25"
                    : "tone-icon"
                }`}
              >
                <Icon className="h-5 w-5" />
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3">
        <div className="rounded-[20px] bg-[var(--soft)] px-4 py-3">
          <p className="truncate text-sm font-semibold text-slate-900">{userName}</p>
          <p className="truncate text-xs text-slate-400">{roleName}</p>
        </div>
      </div>
    </aside>
  );
}
