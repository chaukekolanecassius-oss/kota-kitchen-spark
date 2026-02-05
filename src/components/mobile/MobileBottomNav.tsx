import { Link, useLocation } from "react-router-dom";
import { Home, UtensilsCrossed, ShoppingBag, Phone, Settings, User, Package, LogOut } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

const MobileBottomNav = () => {
  const location = useLocation();
  const { user, signOut, loading } = useAuth();

  const navItems = [
    { name: "Home", href: "/", icon: Home },
    { name: "Menu", href: "/menu", icon: UtensilsCrossed },
    { name: "Order", href: "/order", icon: ShoppingBag },
    { name: "Contact", href: "/contact", icon: Phone },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  const isActive = (href: string) => {
    if (href === "/") {
      return location.pathname === "/";
    }
    return location.pathname.startsWith(href);
  };

  return (
    <nav 
      className="md:hidden fixed bottom-0 left-0 right-0 z-[1000] bg-background border-t border-border shadow-lg"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="flex items-center justify-around h-16">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          
          return (
            <Link
              key={item.name}
              to={item.href}
              className={cn(
                "flex flex-col items-center justify-center flex-1 h-full py-2 px-1 transition-colors",
                "active:scale-95 transition-transform",
                active 
                  ? "text-primary" 
                  : "text-muted-foreground"
              )}
            >
              <div className={cn(
                "flex items-center justify-center w-10 h-10 rounded-2xl transition-all",
                active && "bg-primary/10"
              )}>
                <Icon 
                  className={cn(
                    "h-5 w-5 transition-all",
                    active && "scale-110"
                  )} 
                  strokeWidth={active ? 2.5 : 2}
                />
              </div>
              <span className={cn(
                "text-[10px] mt-0.5 font-medium",
                active && "font-semibold"
              )}>
                {item.name}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default MobileBottomNav;
