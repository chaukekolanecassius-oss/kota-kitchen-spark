import { Link, useLocation } from "react-router-dom";
import { Home, Search, ClipboardList, ShoppingBag, User } from "lucide-react";
import { useCart } from "@/context/CartContext";

const items = [
  { to: "/", label: "Home", icon: Home },
  { to: "/search", label: "Search", icon: Search },
  { to: "/receipts", label: "Orders", icon: ClipboardList },
  { to: "/order", label: "Cart", icon: ShoppingBag, isCart: true },
  { to: "/settings", label: "Profile", icon: User },
];

const MobileBottomNav = () => {
  const location = useLocation();
  const { items: cartItems } = useCart();
  const cartCount = cartItems.reduce((s, i) => s + i.quantity, 0);

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-[1100] bg-background/95 backdrop-blur-lg border-t border-border shadow-[0_-4px_20px_-4px_hsl(var(--kota-brown)/0.15)]"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="grid grid-cols-5 h-[64px]">
        {items.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return (
            <li key={item.label}>
              <Link
                to={item.to}
                aria-label={item.label}
                className="block w-full h-full"
              >
                <div className="relative flex flex-col items-center justify-center gap-0.5 h-full">
                  <div className={`relative transition-transform ${active ? "scale-110" : ""}`}>
                    <Icon
                      className={`h-[22px] w-[22px] ${active ? "text-primary" : "text-muted-foreground"}`}
                      strokeWidth={active ? 2.4 : 2}
                    />
                    {item.isCart && cartCount > 0 && (
                      <span className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-[10px] font-bold text-primary-foreground flex items-center justify-center shadow-[var(--shadow-food)]">
                        {cartCount > 99 ? "99+" : cartCount}
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-medium ${active ? "text-primary" : "text-muted-foreground"}`}
                  >
                    {item.label}
                  </span>
                  {active && (
                    <span className="absolute top-0 h-[3px] w-8 rounded-b-full bg-primary" />
                  )}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

export default MobileBottomNav;
