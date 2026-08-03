import { useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Home, UtensilsCrossed, ReceiptText, User, ShoppingCart } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import CartDrawer from "./CartDrawer";
import { useCart } from "@/context/CartContext";

const leftTabs = [
  { to: "/", label: "Home", icon: Home },
  { to: "/menu", label: "Menu", icon: UtensilsCrossed },
];

const rightTabs = [
  { to: "/receipts", label: "Orders", icon: ReceiptText },
  { to: "/settings", label: "Account", icon: User },
];

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

const MobileTabBar = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const isActive = (to: string) => (to === "/" ? pathname === "/" : pathname.startsWith(to));
  const centerActive = pathname.startsWith("/order");

  const barRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

  const activeKey = [...leftTabs, ...rightTabs].find((t) => isActive(t.to))?.to ?? null;

  useLayoutEffect(() => {
    const measure = () => {
      const bar = barRef.current;
      const el = activeKey ? tabRefs.current[activeKey] : null;
      if (!bar || !el) {
        setIndicator(null);
        return;
      }
      const b = bar.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      setIndicator({ left: r.left - b.left + 8, width: r.width - 16 });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [activeKey]);

  const Tab = ({ to, label, icon: Icon }: { to: string; label: string; icon: typeof Home }) => {
    const active = isActive(to);
    return (
      <Link
        ref={(el) => {
          tabRefs.current[to] = el;
        }}
        to={to}
        aria-label={label}
        aria-current={active ? "page" : undefined}
        className="group relative flex flex-1 flex-col items-center justify-center gap-1 py-3.5"
        style={{ transitionTimingFunction: EASE }}
      >
        <Icon
          className={cn(
            "relative h-6 w-6 transition-all duration-500 will-change-transform",
            active
              ? "-translate-y-0.5 scale-110 text-primary"
              : "text-muted-foreground group-active:scale-90"
          )}
          style={{ transitionTimingFunction: EASE }}
          strokeWidth={active ? 2.4 : 2}
        />
        <span
          className={cn(
            "relative text-[11px] font-medium leading-none transition-all duration-500",
            active ? "text-primary opacity-100" : "text-muted-foreground opacity-70"
          )}
          style={{ transitionTimingFunction: EASE }}
        >
          {label}
        </span>
      </Link>
    );
  };

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 pointer-events-none"
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 0.75rem)" }}
      aria-label="Primary"
    >
      <div className="pointer-events-auto relative mx-3">
        {/* Bar */}
        <div ref={barRef} className="relative flex min-h-[74px] items-stretch rounded-[32px] border border-border/60 bg-background/95 shadow-[0_16px_40px_-12px_hsl(var(--foreground)/0.4)] backdrop-blur-xl supports-[backdrop-filter]:bg-background/85">
          {/* Sliding active indicator */}
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute inset-y-2 z-0 rounded-[22px] bg-primary/10 ring-1 ring-primary/15",
              "transition-[transform,width,opacity] duration-500 will-change-transform",
              indicator ? "opacity-100" : "opacity-0"
            )}
            style={{
              width: indicator?.width ?? 0,
              transform: `translateX(${indicator?.left ?? 0}px)`,
              left: 0,
              transitionTimingFunction: EASE,
            }}
          />

          {leftTabs.map((t) => (
            <Tab key={t.to} {...t} />
          ))}

          {/* Notch spacer */}
          <div className="relative w-[86px] shrink-0">
            <div className="absolute -top-[1px] left-1/2 h-12 w-[86px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-background" />
            <span
              className={cn(
                "absolute bottom-3 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-primary transition-all duration-500",
                centerActive ? "scale-100 opacity-100" : "scale-0 opacity-0"
              )}
              style={{ transitionTimingFunction: EASE }}
            />
          </div>

          {rightTabs.map((t) => (
            <Tab key={t.to} {...t} />
          ))}
        </div>

        {/* Floating center action */}
        <button
          type="button"
          onClick={() => navigate("/order")}
          aria-label="Start an order"
          aria-current={centerActive ? "page" : undefined}
          className={cn(
            "absolute left-1/2 top-0 z-10 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full",
            "bg-gradient-to-br from-kota-green-dark via-kota-green to-kota-green-light text-primary-foreground",
            "shadow-[0_12px_28px_-6px_hsl(var(--kota-green)/0.55)] ring-4 ring-background",
            "transition-all duration-500 hover:scale-105 active:scale-95",
            centerActive && "scale-105"
          )}
          style={{ transitionTimingFunction: EASE }}
        >
          <Crown
            className={cn("h-7 w-7 transition-transform duration-700", centerActive && "rotate-[10deg] scale-110")}
            style={{ transitionTimingFunction: EASE }}
          />
        </button>
      </div>
    </nav>
  );
};

export default MobileTabBar;
