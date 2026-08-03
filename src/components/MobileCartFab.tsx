import CartDrawer from "@/components/CartDrawer";
import { useCart } from "@/context/CartContext";

/** Floating cart access for mobile, shown only when the cart has items. */
const MobileCartFab = () => {
  const { itemCount } = useCart();
  if (itemCount === 0) return null;

  return (
    <div className="md:hidden fixed right-4 top-[calc(env(safe-area-inset-top)+12px)] z-[1000] [&_button]:h-12 [&_button]:w-12 [&_button]:rounded-full [&_button]:border-0 [&_button]:bg-kota-green [&_button]:text-primary-foreground [&_button]:shadow-[0_10px_24px_-10px_hsl(var(--kota-green)/0.9)]">
      <CartDrawer />
    </div>
  );
};

export default MobileCartFab;
