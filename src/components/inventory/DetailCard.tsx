import type { LucideIcon } from "lucide-react";

type DetailCardProps = {
  icon: LucideIcon;
  tone: "tone-peach" | "tone-pink" | "tone-blue" | "tone-violet" | "tone-green";
  title: string;
  action?: React.ReactNode;
  /** DetailRow elements. */
  children: React.ReactNode;
};

/** One colored group of details in the item window. */
export function DetailCard({ icon: Icon, tone, title, action, children }: DetailCardProps) {
  return (
    <section className={`${tone} tone-card rounded-[24px] border-2 p-4 sm:p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-3 text-base font-semibold">
          <span aria-hidden className="tone-icon h-10 w-10 rounded-[14px]">
            <Icon className="h-5 w-5" strokeWidth={1.75} />
          </span>
          {title}
        </h3>
        {action}
      </div>
      <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">{children}</dl>
    </section>
  );
}

type DetailRowProps = { label: string; value?: string | number | null; wide?: boolean };

export function DetailRow({ label, value, wide }: DetailRowProps) {
  return (
    <div className={`min-w-0 ${wide ? "sm:col-span-2" : ""}`}>
      <dt className="text-xs text-slate-600">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-line break-words text-[15px] font-medium text-slate-900">
        {value === null || value === undefined || value === "" ? "—" : value}
      </dd>
    </div>
  );
}
