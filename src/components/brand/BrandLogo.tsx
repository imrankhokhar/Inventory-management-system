import Image from "next/image";
import { Boxes } from "lucide-react";

type BrandLogoProps = {
  logoUrl?: string | null;
  appName?: string;
  size?: "sm" | "md" | "lg";
  showName?: boolean;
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
  className = "",
}: BrandLogoProps) {
  const s = sizes[size];

  const mark = (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden ${s.box} rounded-2xl ${
        logoUrl
          ? "bg-[#ffffff] ring-1 ring-black/5"
          : "bg-[image:var(--button)] text-[var(--button-ink)]"
      }`}
    >
      {logoUrl ? (
        <Image
          src={logoUrl}
          alt={appName}
          width={s.image}
          height={s.image}
          className="h-full w-full object-contain p-1"
          unoptimized
        />
      ) : (
        <Boxes className={size === "lg" ? "h-7 w-7" : "h-5 w-5"} />
      )}
    </div>
  );

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {mark}
      {showName && (
        <div className="min-w-0">
          <p
            className={`line-clamp-2 font-display font-semibold leading-tight text-slate-900 ${s.text}`}
          >
            {appName}
          </p>
        </div>
      )}
    </div>
  );
}
