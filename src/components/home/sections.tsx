import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

export const SectionHeader = ({
  title,
  subtitle,
  actionLabel,
  to,
}: {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  to?: string;
}) => (
  <div className="flex items-end justify-between gap-3 px-4 pb-3">
    <div className="min-w-0">
      <h2 className="truncate text-[17px] font-bold tracking-tight text-foreground">{title}</h2>
      {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
    </div>
    {to && (
      <Link
        to={to}
        className="flex shrink-0 items-center gap-0.5 text-sm font-semibold text-kota-green"
      >
        {actionLabel ?? "See all"} <ChevronRight className="h-4 w-4" />
      </Link>
    )}
  </div>
);

/** Horizontal snap rail used by every carousel section. */
export const Rail = ({ children }: { children: React.ReactNode }) => (
  <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
    {children}
  </div>
);

export const RailSkeleton = ({ count = 3, className = "h-44 w-40" }: { count?: number; className?: string }) => (
  <div className="flex gap-3 overflow-hidden px-4">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className={`shrink-0 animate-pulse rounded-3xl bg-muted ${className}`} />
    ))}
  </div>
);
