import { Link, useLocation } from "react-router-dom";
import { Home, Search, ClipboardList, ShoppingBag, User } from "lucide-react";
import { useCart } from "@/context/CartContext";
import CartDrawer from "./CartDrawer";
import { useState } from "react";

const items = [
  { to: "/", label: "Home", icon: Home },
  { to: "/search", label: "Search", icon: Search },
  { to: "/receipts", label: "Orders", icon: ClipboardList },
  { to: "__cart__", label: "Cart", icon: ShoppingBag },
  { to: "/settings", label: "Profile", icon: User },
];

const MobileBottomNav = () => {
  const location = useLocation();
  const { items: cartItems } = useCart();
  const cartCount = cartItems.reduce((s, i) => s + i.quantity, 0);
  const [cartOpen, setCartOpen] = useState(false);

  return (
    <>
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-[1100] bg-background/95 backdrop-blur-lg border-t border-border shadow-[0_-4px_20px_-4px_hsl(var(--kota-brown)/0.15)]"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <ul className="grid grid-cols-5 h-[64px]">
          {items.map((item) => {
            const Icon = item.icon;
            const isCart = item.to === "__cart__";
            const active = !isCart && location.pathname === item.to;
            const content = (
              <div className="relative flex flex-col items-center justify-center gap-0.5 h-full">
                <div className={`relative transition-transform ${active ? "scale-110" : ""}`}>
                  <Icon className={`h-[22px] w-[22px] ${active ? "text-primary" : "text-muted-foreground"}`} strokeWidth={active ? 2.4 : 2} />
                  {isCart && cartCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-[10px] font-bold text-primary-foreground flex items-center justify-center shadow-[var(--shadow-food)]">
                      {cartCount > 99 ? "99+" : cartCount}
                    </span>
                  )}
                </div>
                <span className={`text-[10px] font-medium ${active ? "text-primary" : "text-muted-foreground"}`}>
                  {item.label}
                </span>
                {active && (
                  <span className="absolute top-0 h-[3px] w-8 rounded-b-full bg-primary" />
                )}
              </div>
            );
            if (isCart) {
              return (
                <li key={item.label}>
                  <button
                    type="button"
                    onClick={() => setCartOpen(true)}
                    className="w-full h-full"
                    aria-label="Open cart"
                  >
                    {content}
                  </button>
                </li>
              );
            }
            return (
              <li key={item.label}>
                <Link to={item.to} className="block w-full h-full" aria-label={item.label}>
                  {content}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {/* Hidden cart drawer trigger — reuse existing component */}
      <div className="hidden">
        <CartDrawer />
      </div>
      {/* Spacer-controlled drawer via state-trigger using a portal-like approach:
          We render an additional CartDrawer instance that is opened by clicking
          its trigger programmatically. Simpler: provide an invisible button via
          ref-less DOM event. */}
      {cartOpen && (
        <CartDrawerOpener onClose={() => setCartOpen(false)} />
      )}
    </>
  );
};

// Helper that mounts CartDrawer and auto-opens it.
import { useEffect, useRef } from "react";
const CartDrawerOpener = ({ onClose }: { onClose: () => void }) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const btn = wrapperRef.current?.querySelector<HTMLButtonElement>("button");
    btn?.click();
    // When the sheet closes, the trigger button retains focus; we listen to
    // any pointer/keyboard event that closes it via the existing component.
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);
  return (
    <div ref={wrapperRef} className="fixed -z-10 opacity-0 pointer-events-none">
      <CartDrawer />
    </div>
  );
};

export default MobileBottomNav;
