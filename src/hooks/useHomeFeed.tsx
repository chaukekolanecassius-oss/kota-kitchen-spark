import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/cloudClient";

export interface OrderItemLike {
  id?: string | number;
  name?: string;
  price?: number;
  quantity?: number;
  image?: string;
  image_url?: string;
  category?: string;
  description?: string;
}

export interface HomeOrder {
  id: string;
  status: string;
  payment_status: string;
  order_number: number | null;
  total_amount: number;
  created_at: string;
  order_items: OrderItemLike[];
}

export interface HomeReward {
  id: string;
  description: string;
  reward_type: string;
  reward_value: string;
  expires_at: string;
}

const ACTIVE_STATUSES = ["pending", "confirmed", "preparing", "ready", "out_for_delivery"];

const asItems = (value: unknown): OrderItemLike[] =>
  Array.isArray(value) ? (value as OrderItemLike[]) : [];

/**
 * Personalised home data: the live order, recent orders (Order again) and the
 * user's most frequently ordered items (Your favourites) plus active rewards.
 * Everything is empty for signed-out users so those sections stay hidden.
 */
export const useHomeFeed = () => {
  const { user } = useAuth();
  const [activeOrder, setActiveOrder] = useState<HomeOrder | null>(null);
  const [recentOrders, setRecentOrders] = useState<HomeOrder[]>([]);
  const [favourites, setFavourites] = useState<OrderItemLike[]>([]);
  const [rewards, setRewards] = useState<HomeReward[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) {
      setActiveOrder(null);
      setRecentOrders([]);
      setFavourites([]);
      setRewards([]);
      setLoading(false);
      return;
    }
    setLoading(true);

    const [ordersRes, rewardsRes] = await Promise.all([
      supabase
        .from("orders")
        .select("id,status,payment_status,order_number,total_amount,created_at,order_items")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(15),
      supabase
        .from("rewards")
        .select("id,description,reward_type,reward_value,expires_at")
        .gt("expires_at", new Date().toISOString())
        .order("expires_at", { ascending: true })
        .limit(5),
    ]);

    const rows: HomeOrder[] = (ordersRes.data || []).map((o) => ({
      ...(o as unknown as HomeOrder),
      order_items: asItems((o as { order_items: unknown }).order_items),
    }));

    setActiveOrder(rows.find((o) => ACTIVE_STATUSES.includes(o.status)) ?? null);
    setRecentOrders(rows.filter((o) => o.order_items.length).slice(0, 6));

    // Frequency map across past orders -> favourites
    const counts = new Map<string, { item: OrderItemLike; count: number }>();
    rows.forEach((o) =>
      o.order_items.forEach((it) => {
        if (!it?.name) return;
        const key = String(it.id ?? it.name);
        const prev = counts.get(key);
        counts.set(key, { item: it, count: (prev?.count ?? 0) + (Number(it.quantity) || 1) });
      }),
    );
    setFavourites(
      Array.from(counts.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 8)
        .map((c) => c.item),
    );

    setRewards((rewardsRes.data as HomeReward[]) || []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [load]);

  return { activeOrder, recentOrders, favourites, rewards, loading, refresh: load };
};

export const ORDER_STAGES = [
  { key: "confirmed", label: "Accepted" },
  { key: "preparing", label: "Preparing" },
  { key: "ready", label: "Ready" },
  { key: "out_for_delivery", label: "On the way" },
];

export const stageIndex = (status: string) => {
  if (status === "pending") return 0;
  const i = ORDER_STAGES.findIndex((s) => s.key === status);
  return i < 0 ? 0 : i;
};
