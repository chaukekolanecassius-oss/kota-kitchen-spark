import { useNavigate } from "react-router-dom";
import { ArrowRight, Clock, CreditCard, ShoppingBag, Store, RotateCcw, History, X } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/context/CartContext";
import { useResumeActivity, type ResumeKind } from "@/hooks/useResumeActivity";
import { clearLastActivity } from "@/hooks/useActivityTracker";

const ICONS: Record<ResumeKind, React.ComponentType<{ className?: string }>> = {
  "live-order": Clock,
  "payment-pending": CreditCard,
  cart: ShoppingBag,
  "business-draft": Store,
  reorder: RotateCcw,
  continue: History,
};

interface OrderItemLike {
  id?: string | number;
  name?: string;
  price?: number;
  quantity?: number;
  image?: string;
  category?: string;
  description?: string;
}

const ResumeCard = () => {
  const { activity, loading, refresh } = useResumeActivity();
  const { addItem, updateQuantity } = useCart();
  const navigate = useNavigate();

  if (loading || !activity) return null;

  const Icon = ICONS[activity.kind];

  const handleClick = () => {
    if (activity.kind === "reorder") {
      const items = (activity.meta?.orderItems as OrderItemLike[]) || [];
      items.forEach((it) => {
        if (!it?.name) return;
        const id = it.id ?? it.name;
        addItem({
          id,
          name: it.name,
          price: Number(it.price) || 0,
          image: it.image || "",
          description: it.description || "",
          category: it.category || "",
        });
        if ((it.quantity ?? 1) > 1) updateQuantity(id, it.quantity as number);
      });
      toast.success("Added your last order to the cart");
    }

    navigate(activity.to);

    const scrollY = Number(activity.meta?.scrollY ?? 0);
    if (scrollY > 0) {
      window.setTimeout(() => window.scrollTo({ top: scrollY, behavior: "smooth" }), 350);
    }
  };

  const handleDismiss = (e: React.MouseEvent) => {
    e.stopPropagation();
    clearLastActivity();
    refresh();
  };

  return (
    <section className="px-4 pt-5">
      <div className="relative flex w-full items-center gap-3 rounded-3xl border border-kota-green/25 bg-kota-green/5 p-4 text-left">
        <button
          type="button"
          onClick={handleClick}
          className="flex min-w-0 flex-1 items-center gap-3 text-left transition-transform active:scale-[0.99]"
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-kota-green text-primary-foreground">
            <Icon className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-foreground">{activity.title}</span>
            <span className="block truncate text-xs text-muted-foreground">{activity.description}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-kota-green px-3 py-1.5 text-xs font-semibold text-primary-foreground">
            {activity.actionLabel} <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </button>
        {activity.kind === "continue" && (
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </section>
  );
};

export default ResumeCard;
