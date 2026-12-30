import {
  Bot,
  Building2,
  ClipboardCheck,
  ImageIcon,
  LayoutDashboard,
  Package,
  Palette,
  Settings,
  Shield,
  Tags,
  UserRound,
  Users,
  UtensilsCrossed,
} from "lucide-react";

const ICONS = {
  ai: Bot,
  approvals: ClipboardCheck,
  branding: ImageIcon,
  categories: Tags,
  dashboard: LayoutDashboard,
  departments: Building2,
  inventory: Package,
  kitchen: UtensilsCrossed,
  profile: UserRound,
  roles: Shield,
  settings: Settings,
  theme: Palette,
  users: Users,
};

type PageHeaderProps = {
  icon: keyof typeof ICONS;
  title: string;
  description?: string;
  actions?: React.ReactNode;
};

export function PageHeader({ icon, title, description, actions }: PageHeaderProps) {
  const Icon = ICONS[icon];

  return (
    <div className="brand-banner relative overflow-hidden rounded-[32px] px-6 py-7 md:px-8">
      <span
        aria-hidden
        className="pointer-events-none absolute -right-12 -top-24 h-56 w-56 rounded-full bg-[#ffffff] opacity-20"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-20 right-40 h-36 w-36 rounded-full bg-[#ffffff] opacity-20"
      />
      <div className="relative flex flex-wrap items-center justify-between gap-5">
        <div className="flex min-w-0 items-center gap-5">
          <span
            aria-hidden
            className="hidden h-[72px] w-[72px] shrink-0 -rotate-6 items-center justify-center rounded-[24px] bg-[var(--panel)] text-[var(--accent-text)] shadow-[0_12px_26px_var(--shadow-tint)] sm:flex"
          >
            <Icon className="h-9 w-9" strokeWidth={1.75} />
          </span>
          <div className="min-w-0 max-w-2xl">
            <h1 className="font-display text-[1.75rem] font-semibold leading-tight md:text-4xl">
              {title}
            </h1>
            {description && (
              <p className="mt-2 max-w-xl text-[15px] leading-relaxed">{description}</p>
            )}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
      </div>
    </div>
  );
}
