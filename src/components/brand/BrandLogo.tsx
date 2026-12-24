import Image from "next/image";
import { Boxes } from "lucide-react";

type BrandLogoProps = {
  logoUrl?: string | null;
  appName?: string;
  size?: "sm" | "md" | "lg";
  showName?: boolean;
  inverted?: boolean;
  layout?: "inline" | "stacked";
  className?: string;
};

const sizes = {
  sm: { box: "h-9 w-9", image: 36, text: "text-sm" },
  md: { box: "h-11 w-11", image: 44, text: "text-base" },
  lg: { box: "h-16 w-16", image: 64, text: "text-2xl" },
};

export function BrandLogo({
  logoUrl,
  appName = "StockDesk",
  size = "md",
  showName = true,
  inverted = false,
  layout = "inline",
  className = "",
}: BrandLogoProps) {
  const s = sizes[size];
  const stacked = layout === "stacked";

  const mark = (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden ${
        stacked && logoUrl
          ? "h-36 w-full rounded-2xl bg-white p-3 ring-1 ring-black/5"
          : `${s.box} rounded-2xl ${
              logoUrl
                ? "bg-white ring-1 ring-black/5"
                : inverted
                  ? "bg-gradient-to-br from-teal-400 to-cyan-500 text-slate-950 shadow-lg shadow-teal-500/30"
                  : "bg-gradient-to-br from-teal-500 to-cyan-600 text-white shadow-lg shadow-teal-600/20"
            }`
      }`}
    >
      {logoUrl ? (
        <Image
          src={logoUrl}
          alt={appName}
          width={stacked ? 360 : s.image}
          height={stacked ? 144 : s.image}
          className={`h-full w-full object-contain ${stacked ? "p-1" : "p-1"}`}
          unoptimized
        />
      ) : (
        <Boxes className={size === "lg" ? "h-7 w-7" : "h-5 w-5"} />
      )}
    </div>
  );

  return (
    <div
      className={`flex ${stacked ? "flex-col items-start gap-3" : "items-center gap-3"} ${className}`}
    >
      {mark}
      {showName && (
        <div className="min-w-0">
          <p
            className={`${stacked ? "leading-tight" : "truncate"} font-display font-semibold ${s.text} ${
              inverted ? "text-white" : "text-slate-900 dark:text-slate-100"
            }`}
          >
            {appName}
          </p>
        </div>
      )}
    </div>
  );
}
