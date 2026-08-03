import CartDrawer from "@/components/CartDrawer";
import { useCart } from "@/context/CartContext";

/** Floating cart access for mobile, anchored at the bottom above the tab bar. */
const MobileCartFab = () => {
  const { itemCount } = useCart();
  if (itemCount === 0) return null;

  return (
    <div className="md:hidden fixed right-4 z-[1000] bottom-[calc(env(safe-area-inset-bottom)+92px)] [&_button]:h-14 [&_button]:w-14 [&_button]:rounded-full [&_button]:border-0 [&_button]:bg-kota-green [&_button]:text-primary-foreground [&_button]:shadow-[0_12px_28px_-8px_hsl(var(--kota-green)/0.7)] [&_button]:transition-transform [&_button]:active:scale-95">
      <CartDrawer />
    </div>
  );
};

export default MobileCartFab;
