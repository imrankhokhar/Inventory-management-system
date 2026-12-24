type PageHeaderProps = {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  eyebrow?: string;
};

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: PageHeaderProps) {
  return (
    <div className="brand-banner relative overflow-hidden rounded-3xl border border-white/70 px-6 py-7 text-white shadow-xl shadow-slate-900/10 md:px-8">
      <div className="brand-banner-glow pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full blur-3xl" />
      <div className="brand-banner-glow-soft pointer-events-none absolute bottom-0 left-1/3 h-28 w-28 rounded-full blur-2xl" />
      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          {eyebrow && (
            <p className="brand-banner-eyebrow mb-2 text-[11px] font-semibold uppercase tracking-[0.22em]">
              {eyebrow}
            </p>
          )}
          <h1 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">
            {title}
          </h1>
          {description && (
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300">
              {description}
            </p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
      </div>
    </div>
  );
}
