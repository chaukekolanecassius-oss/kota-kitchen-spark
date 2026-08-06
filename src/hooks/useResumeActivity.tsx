import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/context/CartContext";
import { supabase } from "@/integrations/supabase/cloudClient";
import { readLastActivity } from "@/hooks/useActivityTracker";

export type ResumeKind =
  | "live-order"
  | "payment-pending"
  | "cart"
  | "business-draft"
  | "reorder"
  | "continue";


export interface ResumeActivity {
  kind: ResumeKind;
  title: string;
  description: string;
  actionLabel: string;
  to: string;
  meta?: Record<string, unknown>;
}

const BUSINESS_DRAFT_KEY = "kota-business-draft-v1";

const ACTIVE_STATUSES = ["pending", "confirmed", "preparing", "ready", "out_for_delivery"];

export const useResumeActivity = () => {
  const { user } = useAuth();
  const { items, itemCount, total } = useCart();
  const [activity, setActivity] = useState<ResumeActivity | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  useEffect(() => {
    let cancelled = false;

    const resolve = async () => {
      setLoading(true);

      let liveOrder: { id: string; status: string; order_number: number | null; payment_status: string; total_amount: number } | null = null;
      let lastOrder: { id: string; order_items: unknown; created_at: string } | null = null;

      if (user) {
        const { data } = await supabase
          .from("orders")
          .select("id,status,order_number,payment_status,total_amount,order_items,created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(5);

        const rows = data || [];
        liveOrder = rows.find((o) => ACTIVE_STATUSES.includes(o.status)) ?? null;
        lastOrder = rows[0] ?? null;
      }

      let next: ResumeActivity | null = null;

      if (liveOrder && liveOrder.payment_status === "pending") {
        next = {
          kind: "payment-pending",
          title: "Finish your payment",
          description: `Order #${liveOrder.order_number ?? "—"} · R${Number(liveOrder.total_amount).toFixed(2)} awaiting payment`,
          actionLabel: "Complete payment",
          to: "/receipts",
        };
      } else if (liveOrder) {
        next = {
          kind: "live-order",
          title: "Your order is on the way",
          description: `Order #${liveOrder.order_number ?? "—"} · ${liveOrder.status.replace(/_/g, " ")}`,
          actionLabel: "Track order",
          to: "/receipts",
        };
      } else if (itemCount > 0) {
        next = {
          kind: "cart",
          title: "You left items in your cart",
          description: `${itemCount} item${itemCount > 1 ? "s" : ""} · R${total.toFixed(2)}`,
          actionLabel: "Continue checkout",
          to: "/order",
        };
      } else if (localStorage.getItem(BUSINESS_DRAFT_KEY)) {
        next = {
          kind: "business-draft",
          title: "Finish registering your store",
          description: "Your business application is saved as a draft",
          actionLabel: "Continue application",
          to: "/register-business",
        };
      } else if (lastOrder && Array.isArray(lastOrder.order_items) && lastOrder.order_items.length) {
        next = {
          kind: "reorder",
          title: "Order it again",
          description: "Reorder your last meal in one tap",
          actionLabel: "Reorder",
          to: "/order",
          meta: { orderItems: lastOrder.order_items },
        };
      }

      if (!next) {
        const last = readLastActivity();
        if (last) {
          next = {
            kind: "continue",
            title: "Continue where you left off",
            description: last.label,
            actionLabel: "Continue",
            to: last.path,
            meta: { scrollY: last.scrollY ?? 0 },
          };
        }
      }

      if (!cancelled) {

        setActivity(next);
        setLoading(false);
      }
    };

    resolve();
    return () => {
      cancelled = true;
    };
  }, [user, itemCount, total, items, refreshKey]);

  // Re-check whenever the user comes back to the app
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [refresh]);


  return { activity, loading, refresh };
};
