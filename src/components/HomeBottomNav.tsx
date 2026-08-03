import { NavLink, Link } from "react-router-dom";
import { Home, Search, ReceiptText, User, UtensilsCrossed } from "lucide-react";

const leftItems = [
  { to: "/", label: "Home", icon: Home, end: true },
  { to: "/menu", label: "Browse", icon: Search, end: false },
];

const rightItems = [
  { to: "/orders", label: "Orders", icon: ReceiptText, end: false },
  { to: "/settings", label: "Profile", icon: User, end: false },
];

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
    isActive ? "text-kota-red" : "text-muted-foreground"
  }`;

const HomeBottomNav = () => {
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="relative mx-auto flex max-w-3xl items-stretch justify-between px-2">
        {leftItems.map(({ to, label, icon: Icon, end }) => (
          <li key={label} className="flex-1">
            <NavLink to={to} end={end} className={linkClass}>
              {({ isActive }) => (
                <>
                  <Icon className="h-5 w-5" strokeWidth={isActive ? 2.4 : 1.8} aria-hidden="true" />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}

        <li className="flex-1">
          <Link
            to="/order"
            aria-label="Start your order"
            className="mx-auto -mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-kota-red text-primary-foreground shadow-[var(--shadow-food)] ring-4 ring-background transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <UtensilsCrossed className="h-6 w-6" aria-hidden="true" />
          </Link>
        </li>

        {rightItems.map(({ to, label, icon: Icon, end }) => (
          <li key={label} className="flex-1">
            <NavLink to={to} end={end} className={linkClass}>
              {({ isActive }) => (
                <>
                  <Icon className="h-5 w-5" strokeWidth={isActive ? 2.4 : 1.8} aria-hidden="true" />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default HomeBottomNav;
