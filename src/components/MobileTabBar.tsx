import { Link, useLocation, useNavigate } from "react-router-dom";
import { Home, UtensilsCrossed, ReceiptText, User, Crown } from "lucide-react";
import { cn } from "@/lib/utils";

const leftTabs = [
  { to: "/", label: "Home", icon: Home },
  { to: "/menu", label: "Menu", icon: UtensilsCrossed },
];

const rightTabs = [
  { to: "/receipts", label: "Orders", icon: ReceiptText },
  { to: "/settings", label: "Account", icon: User },
];

const MobileTabBar = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const isActive = (to: string) => (to === "/" ? pathname === "/" : pathname.startsWith(to));
  const centerActive = pathname.startsWith("/order");

  const Tab = ({ to, label, icon: Icon }: { to: string; label: string; icon: typeof Home }) => {
    const active = isActive(to);
    return (
      <Link
        to={to}
        aria-label={label}
        aria-current={active ? "page" : undefined}
        className="group relative flex flex-1 flex-col items-center justify-center py-3"
      >
        <Icon
          className={cn(
            "h-[22px] w-[22px] transition-all duration-300 ease-out",
            active
              ? "-translate-y-0.5 scale-110 text-kota-red"
              : "text-muted-foreground group-active:scale-90"
          )}
          strokeWidth={active ? 2.4 : 2}
        />
        <span
          className={cn(
            "absolute bottom-1.5 h-1.5 w-1.5 rounded-full bg-kota-red transition-all duration-300 ease-out",
            active ? "scale-100 opacity-100" : "scale-0 opacity-0"
          )}
        />
      </Link>
    );
  };

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 pointer-events-none"
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 0.75rem)" }}
      aria-label="Primary"
    >
      <div className="pointer-events-auto relative mx-4">
        {/* Bar */}
        <div className="relative flex items-stretch rounded-[28px] border border-border/60 bg-background/95 shadow-[0_12px_30px_-10px_hsl(var(--foreground)/0.35)] backdrop-blur supports-[backdrop-filter]:bg-background/85">
          {leftTabs.map((t) => (
            <Tab key={t.to} {...t} />
          ))}

          {/* Notch spacer */}
          <div className="relative w-20 shrink-0">
            <div className="absolute -top-[1px] left-1/2 h-10 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-background" />
            <span
              className={cn(
                "absolute bottom-2 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-kota-red transition-all duration-300",
                centerActive ? "scale-100 opacity-100" : "scale-0 opacity-0"
              )}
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
            "absolute left-1/2 top-0 z-10 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full",
            "bg-gradient-to-br from-kota-red to-kota-yellow text-white",
            "shadow-[0_10px_24px_-6px_hsl(var(--kota-red)/0.6)] ring-4 ring-background",
            "transition-transform duration-300 ease-out hover:scale-105 active:scale-95",
            centerActive && "scale-105"
          )}
        >
          <Crown className={cn("h-6 w-6 transition-transform duration-500", centerActive && "rotate-[8deg]")} />
        </button>
      </div>
    </nav>
  );
};

export default MobileTabBar;
