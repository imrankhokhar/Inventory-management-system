import { ImageIcon } from "lucide-react";

type InventoryThumbProps = {
  src?: string | null;
  alt: string;
  size?: "sm" | "md" | "xl" | "lg";
};

const sizeClass = {
  sm: "h-10 w-10",
  md: "h-14 w-14",
  xl: "h-20 w-20",
  lg: "h-28 w-28",
};

export function InventoryThumb({
  src,
  alt,
  size = "sm",
}: InventoryThumbProps) {
  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-slate-100 ring-1 ring-slate-200 ${sizeClass[size]}`}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className="h-full w-full object-cover" />
      ) : (
        <ImageIcon className="h-4 w-4 text-slate-400" />
      )}
    </div>
  );
}
