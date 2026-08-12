import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Search,
  Star,
  Bike,
  Clock,
  ChevronRight,
  ChevronDown,
  Zap,
  Bell,
  SlidersHorizontal,
  LogIn,
  LogOut,
  MapPin,
  Plus,
  RotateCcw,
  Gift,
  Sparkles,
  Tag,
  Heart,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/context/CartContext";
import { useApprovedVendors } from "@/hooks/useApprovedVendors";
import { useGreeting } from "@/hooks/useGreeting";
import { useHomeFeed, type OrderItemLike } from "@/hooks/useHomeFeed";
import { supabase } from "@/integrations/supabase/cloudClient";
import { Badge } from "@/components/ui/badge";
import ResumeCard from "@/components/home/ResumeCard";
import ActiveOrderCard from "@/components/home/ActiveOrderCard";
import { SectionHeader, Rail, RailSkeleton } from "@/components/home/sections";
import { SmartImage } from "@/components/ui/smart-image";
import { prefetchImages } from "@/lib/image";
import kotaImg from "@/assets/menu-kota.jpg";
import burgerImg from "@/assets/gourmet-burgers.jpg";
import sandwichImg from "@/assets/club-sandwich-combo.jpg";
import chipsImg from "@/assets/menu-chips.jpg";
import drinksImg from "@/assets/menu-coke.jpg";
import vetkoekImg from "@/assets/menu-vetkoek.jpg";
import spatloImg from "@/assets/spatlo-special.jpg";
import extrasImg from "@/assets/loaded-chips-combo.jpg";

const CATEGORY_IMAGES: { match: string[]; image: string }[] = [
  { match: ["kota", "spatlo", "sphatlo", "bunny"], image: kotaImg },
  { match: ["burger", "beef", "patty"], image: burgerImg },
  { match: ["sandwich", "toast", "bread"], image: sandwichImg },
  { match: ["chip", "fries", "slap"], image: chipsImg },
  { match: ["drink", "cold", "juice", "soda", "coke", "water", "cola"], image: drinksImg },
  { match: ["vetkoek", "traditional", "breakfast", "egg"], image: vetkoekImg },
  { match: ["combo", "meal", "special", "platter"], image: spatloImg },
  { match: ["extra", "russian", "vienna", "polony", "bacon", "cheese", "topping"], image: extrasImg },
];

const categoryImage = (name: string) => {
  const n = (name || "").toLowerCase();
  return CATEGORY_IMAGES.find((c) => c.match.some((m) => n.includes(m)))?.image ?? kotaImg;
};

// image_url may be a JSON array of urls or a single url
const firstImage = (imageUrl: string | null): string | null => {
  if (!imageUrl) return null;
  try {
    const parsed = JSON.parse(imageUrl);
    if (Array.isArray(parsed) && parsed.length) return parsed[0];
  } catch {}
  return imageUrl;
};

const FALLBACK_CATEGORIES = ["Kotas", "Burgers", "Chips", "Drinks", "Extras"];

interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
  image_url: string | null;
  rating: number | null;
  preparation_time: number | null;
  created_at?: string;
}

interface MobileHomeProps {
  heroSrc: string;
}

const MobileHome = ({ heroSrc }: MobileHomeProps) => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { addItem, updateQuantity } = useCart();
  const { vendors, loading: vendorsLoading } = useApprovedVendors();
  const { greeting, dealsLabel } = useGreeting();
  const { activeOrder, recentOrders, favourites, rewards } = useHomeFeed();
  const [categories, setCategories] = useState<string[]>([]);
  const [storeId, setStoreId] = useState<string | null>(null);
  const [storeResolved, setStoreResolved] = useState(false);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [newItems, setNewItems] = useState<MenuItem[]>([]);
  const [itemsLoading, setItemsLoading] = useState(true);
  // Real photos pulled from every store's own menu
  const [vendorImages, setVendorImages] = useState<Record<string, string>>({});
  const [categoryPhotos, setCategoryPhotos] = useState<Record<string, string>>({});

  // Resolve the user's preferred store FIRST so we never render another
  // store's menu and then swap it out for the correct one.
  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!user) {
        setStoreId(null);
        setStoreResolved(true);
        return;
      }
      setStoreResolved(false);
      const { data: profile } = await supabase
        .from("profiles")
        .select("nearest_shop")
        .eq("user_id", user.id)
        .maybeSingle();
      if (!active) return;
      setStoreId(profile?.nearest_shop ?? null);
      setStoreResolved(true);
    };
    load();
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!storeResolved) return;
    let active = true;
    const loadItems = async () => {
      setItemsLoading(true);
      let query = supabase
        .from("menu_items")
        .select("id,name,price,category,image_url,rating,preparation_time,created_at")
        .eq("is_available", true)
        .order("rating", { ascending: false })
        .limit(30);
      let newQuery = supabase
        .from("menu_items")
        .select("id,name,price,category,image_url,rating,preparation_time,created_at")
        .eq("is_available", true)
        .order("created_at", { ascending: false })
        .limit(8);
      if (storeId) {
        query = query.eq("vendor_id", storeId);
        newQuery = newQuery.eq("vendor_id", storeId);
      }
      const [{ data }, { data: fresh }] = await Promise.all([query, newQuery]);
      if (!active) return;
      setItems((data as MenuItem[]) || []);
      setNewItems((fresh as MenuItem[]) || []);
      setItemsLoading(false);
    };
    loadItems();
    return () => {
      active = false;
    };
  }, [storeId, storeResolved]);

  useEffect(() => {
    if (!storeResolved) return;
    let active = true;
    const loadCategories = async () => {
      let query = supabase.from("menu_items").select("category").eq("is_available", true);
      if (storeId) query = query.eq("vendor_id", storeId);
      const { data } = await query;
      if (!active) return;
      const unique = Array.from(
        new Set((data || []).map((r: { category: string | null }) => r.category).filter(Boolean) as string[])
      );
      setCategories(unique.length ? unique : FALLBACK_CATEGORIES);
    };
    loadCategories();
    return () => {
      active = false;
    };
  }, [storeId, storeResolved]);

  // Pull real photos from every store's menu (used for store cards & category tiles)
  useEffect(() => {
    const loadStorePhotos = async () => {
      const { data } = await supabase
        .from("menu_items")
        .select("vendor_id,category,image_url")
        .eq("is_available", true)
        .not("image_url", "is", null)
        .limit(500);
      const byVendor: Record<string, string> = {};
      const byCategory: Record<string, string> = {};
      (data || []).forEach((row: { vendor_id: string; category: string | null; image_url: string | null }) => {
        const img = firstImage(row.image_url);
        if (!img) return;
        if (row.vendor_id && !byVendor[row.vendor_id]) byVendor[row.vendor_id] = img;
        const cat = (row.category || "").toLowerCase();
        if (cat && !byCategory[cat]) byCategory[cat] = img;
      });
      setVendorImages(byVendor);
      setCategoryPhotos(byCategory);
    };
    loadStorePhotos();
  }, []);

  // Warm the cache for the Menu screen while the user is still browsing home
  useEffect(() => {
    const urls = Object.values(vendorImages);
    if (urls.length) prefetchImages(urls, { width: 400, height: 300 });
  }, [vendorImages]);

  const firstName =
    (user?.user_metadata?.full_name as string | undefined)?.split(" ")[0] ||
    user?.email?.split("@")[0] ||
    null;

  const selectedStore = vendors.find((v) => v.id === storeId);

  const itemsByCategory = (cat: string) =>
    items.find(
      (it) => (it.category || "").toLowerCase() === cat.toLowerCase() && firstImage(it.image_url)
    );

  const tileImage = (cat: string) =>
    firstImage(itemsByCategory(cat)?.image_url ?? null) ||
    categoryPhotos[(cat || "").toLowerCase()] ||
    categoryImage(cat);

  const vendorImage = (v: { id: string; logo_url: string | null; business_name: string }) =>
    v.logo_url || vendorImages[v.id] || categoryImage(v.business_name);

  const heroImage =
    firstImage(items.find((it) => firstImage(it.image_url))?.image_url ?? null) || heroSrc;

  const itemImage = (item: MenuItem) =>
    firstImage(item.image_url) ||
    categoryPhotos[(item.category || "").toLowerCase()] ||
    categoryImage(`${item.name} ${item.category}`);

  const popularItems = items.slice(0, 8);
  const recommendedItems = items.slice(8, 14).length ? items.slice(8, 14) : items.slice(0, 6);
  const underFifty = useMemo(
    () => items.filter((i) => Number(i.price) > 0 && Number(i.price) <= 50).slice(0, 8),
    [items],
  );
  const nearYou = useMemo(() => vendors.slice(0, 5), [vendors]);

  const addToCart = (item: MenuItem) => {
    addItem({
      id: item.id,
      name: item.name,
      price: Number(item.price) || 0,
      image: itemImage(item),
      description: "",
      category: item.category || "",
    });
    toast.success(`${item.name} added to cart`);
  };

  const reorder = (orderItems: OrderItemLike[]) => {
    orderItems.forEach((it) => {
      if (!it?.name) return;
      const id = it.id ?? it.name;
      addItem({
        id,
        name: it.name,
        price: Number(it.price) || 0,
        image: it.image || it.image_url || "",
        description: it.description || "",
        category: it.category || "",
      });
      if ((it.quantity ?? 1) > 1) updateQuantity(id, it.quantity as number);
    });
    toast.success("Added to your cart");
    navigate("/order");
  };

  return (
    <div className="md:hidden bg-background pb-2">
      {/* Green header */}
      <header
        className="relative z-30 rounded-b-[28px] bg-[linear-gradient(160deg,hsl(var(--kota-green)),hsl(var(--kota-green-light)))] px-4 pb-6 shadow-[0_12px_30px_-20px_hsl(var(--kota-green))]"
        style={{ paddingTop: "calc(max(env(safe-area-inset-top, 0px), 28px) + 0.75rem)" }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              to={user ? "/settings" : "/auth"}
              aria-label="Account"
              className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-background/25 text-sm font-bold text-primary-foreground ring-1 ring-primary-foreground/40"
            >
              {(firstName || "K").charAt(0).toUpperCase()}
            </Link>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-bold leading-tight text-primary-foreground">
                {greeting}
                {firstName ? `, ${firstName}` : ""}
              </p>
              <button
                type="button"
                onClick={() => {
                  if (!user) return navigate("/auth");
                  document
                    .getElementById("featured-stores")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className="mt-0.5 flex max-w-full items-center gap-1 rounded-full text-left text-xs font-medium text-primary-foreground/90 active:opacity-80"
              >
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {selectedStore
                    ? `${selectedStore.business_name}${selectedStore.place ? ` · ${selectedStore.place}` : ""}`
                    : "Choose your store"}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0" />
              </button>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              to={user ? "/receipts" : "/auth"}
              aria-label="Notifications"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-background/20 ring-1 ring-primary-foreground/30"
            >
              <Bell className="h-[18px] w-[18px] text-primary-foreground" />
            </Link>
            {user ? (
              <button
                type="button"
                onClick={signOut}
                aria-label="Sign out"
                className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-background/20 px-3 text-xs font-semibold text-primary-foreground ring-1 ring-primary-foreground/30 transition-transform active:scale-95"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            ) : (
              <Link
                to="/auth"
                className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-background/20 px-3 text-xs font-semibold text-primary-foreground ring-1 ring-primary-foreground/30 transition-transform active:scale-95"
              >
                <LogIn className="h-4 w-4" />
                Sign in
              </Link>
            )}
          </div>
        </div>

        {/* Search + filter */}
        <div className="mt-4 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate("/menu?focus=1")}
            className="flex flex-1 items-center gap-2 rounded-full bg-card px-4 py-3 text-left text-sm text-muted-foreground shadow-[0_6px_16px_-10px_hsl(var(--foreground)/0.4)]"
          >
            <Search className="h-4 w-4" />
            Search food...
          </button>
          <button
            type="button"
            onClick={() => navigate("/menu?filter=1")}
            aria-label="Filter menu"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-card text-kota-green shadow-[0_10px_20px_-12px_hsl(var(--foreground)/0.6)] transition-transform active:scale-95"
          >
            <SlidersHorizontal className="h-5 w-5" />
          </button>
        </div>

        {/* Circular food categories */}
        <div className="-mx-4 mt-5 flex gap-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {(categories.length ? categories : FALLBACK_CATEGORIES).map((cat) => (
            <Link
              key={`img-${cat}`}
              to={`/menu?category=${encodeURIComponent(cat)}`}
              className="w-[64px] shrink-0 text-center"
            >
              <span className="block overflow-hidden rounded-full border-2 border-primary-foreground/70 bg-card shadow-[0_8px_18px_-10px_hsl(var(--foreground)/0.5)] transition-transform active:scale-95">
                <SmartImage
                  src={tileImage(cat)}
                  alt={cat}
                  width={64}
                  height={64}
                  className="h-16 w-16 object-cover"
                  wrapperClassName="h-16 w-16 rounded-full"
                />
              </span>
              <span className="mt-1.5 block truncate text-[11px] font-semibold text-primary-foreground">
                {cat}
              </span>
            </Link>
          ))}
        </div>
      </header>

      {/* Active order or continue where you left off */}
      {activeOrder ? <ActiveOrderCard order={activeOrder} /> : <ResumeCard />}

      {/* Today's special */}
      <section className="px-4 pt-5">
        <div className="relative overflow-hidden rounded-3xl shadow-[var(--shadow-food)]">
          <SmartImage
            src={heroImage}
            alt="Freshly made kota"
            width={420}
            height={176}
            priority
            className="h-44 w-full object-cover"
            wrapperClassName="h-44 w-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-4">
            <Badge className="mb-2 bg-kota-green text-primary-foreground hover:bg-kota-green">
              Today's special
            </Badge>
            <h1 className="text-xl font-bold leading-snug text-white">
              Township's tastiest kotas, delivered hot
            </h1>
            <Link
              to="/order"
              className="mt-3 inline-flex items-center gap-1 rounded-full bg-kota-green px-5 py-2 text-sm font-semibold text-primary-foreground"
            >
              Order now <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Featured stores */}
      <section id="featured-stores" className="scroll-mt-4 pt-6">
        <SectionHeader title="Featured stores" actionLabel="Change store" to="/settings" />
        {vendorsLoading ? (
          <RailSkeleton count={2} className="h-40 w-64" />
        ) : vendors.length === 0 ? (
          <p className="px-4 text-sm text-muted-foreground">No stores available yet.</p>
        ) : (
          <Rail>
            {vendors.map((v) => (
              <Link
                key={v.id}
                to={v.slug ? `/vendor/${v.slug}/menu` : "/menu"}
                className="w-64 shrink-0 snap-start overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition-transform active:scale-[0.98]"
              >
                <div className="relative h-24 overflow-hidden bg-muted">
                  <SmartImage
                    src={vendorImage(v)}
                    alt={v.business_name}
                    width={256}
                    height={96}
                    fallbackSrc={vendorImages[v.id] || categoryImage(v.business_name)}
                    className="h-full w-full object-cover"
                    wrapperClassName="h-full w-full"
                  />
                  <span className="absolute bottom-2 left-2 grid h-9 w-9 place-items-center rounded-full bg-card text-sm font-bold text-kota-green shadow-md">
                    {v.business_name.charAt(0)}
                  </span>
                  {v.is_load_shedding && (
                    <Badge className="absolute right-2 top-2 gap-1 bg-kota-brown text-primary-foreground">
                      <Zap className="h-3 w-3" /> Offline
                    </Badge>
                  )}
                </div>
                <div className="p-3">
                  <p className="truncate text-sm font-semibold text-foreground">{v.business_name}</p>
                  <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-kota-green-light text-kota-green-light" />
                      {v.rating ? v.rating.toFixed(1) : "New"}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> 15-25 min
                    </span>
                    <span className="flex items-center gap-1">
                      <Bike className="h-3.5 w-3.5" />
                      R{(v.delivery_fee ?? 8).toFixed(2)}
                    </span>
                  </div>
                  {(v.place || v.town) && (
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {[v.place, v.town].filter(Boolean).join(", ")}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </Rail>
        )}
      </section>

      {/* Order again */}
      {recentOrders.length > 0 && (
        <section className="pt-6">
          <SectionHeader title="Order again" subtitle="Your recent meals, one tap away" />
          <Rail>
            {recentOrders.map((o) => {
              const names = o.order_items.map((i) => i.name).filter(Boolean) as string[];
              return (
                <div
                  key={o.id}
                  className="w-64 shrink-0 snap-start rounded-3xl border border-border bg-card p-3.5 shadow-sm"
                >
                  <p className="truncate text-sm font-semibold text-foreground">
                    {names[0] ?? `Order #${o.order_number ?? ""}`}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {names.length > 1 ? `+${names.length - 1} more · ` : ""}
                    R{Number(o.total_amount).toFixed(2)}
                  </p>
                  <button
                    type="button"
                    onClick={() => reorder(o.order_items)}
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-kota-green px-4 py-2 text-xs font-semibold text-primary-foreground transition-transform active:scale-95"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reorder
                  </button>
                </div>
              );
            })}
          </Rail>
        </section>
      )}

      {/* Popular right now */}
      <section className="pt-6">
        <SectionHeader title="Popular right now" to="/menu" />
        {itemsLoading ? (
          <RailSkeleton />
        ) : (
          <Rail>
            {popularItems.map((item) => (
              <div
                key={item.id}
                className="w-40 shrink-0 snap-start overflow-hidden rounded-3xl border border-border bg-card shadow-sm"
              >
                <Link to="/menu">
                  <SmartImage
                    src={itemImage(item)}
                    alt={item.name}
                    width={160}
                    height={112}
                    className="h-28 w-full object-cover"
                    wrapperClassName="h-28 w-full"
                  />
                </Link>
                <div className="p-3">
                  <p className="truncate text-sm font-semibold text-foreground">{item.name}</p>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-sm font-bold text-kota-green">
                      R{Number(item.price).toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={() => addToCart(item)}
                      aria-label={`Add ${item.name} to cart`}
                      className="grid h-7 w-7 place-items-center rounded-full bg-kota-green text-primary-foreground transition-transform active:scale-90"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </Rail>
        )}
      </section>

      {/* Recommended for you */}
      {recommendedItems.length > 0 && (
        <section className="pt-6">
          <SectionHeader title="Recommended for you" to="/menu" />
          <div className="space-y-3 px-4">
            {recommendedItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-3xl border border-border bg-card p-3"
              >
                <Link to="/menu" className="shrink-0">
                  <SmartImage
                    src={itemImage(item)}
                    alt={item.name}
                    width={64}
                    height={64}
                    className="h-16 w-16 object-cover"
                    wrapperClassName="h-16 w-16 shrink-0 rounded-2xl"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">{item.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{item.category}</p>
                  <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {item.preparation_time ?? 15} min
                    </span>
                    <span className="flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-kota-green text-kota-green" />
                      {item.rating ? Number(item.rating).toFixed(1) : "New"}
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <span className="text-sm font-bold text-kota-green">
                    R{Number(item.price).toFixed(2)}
                  </span>
                  <button
                    type="button"
                    onClick={() => addToCart(item)}
                    aria-label={`Add ${item.name} to cart`}
                    className="grid h-7 w-7 place-items-center rounded-full bg-kota-green text-primary-foreground transition-transform active:scale-90"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Deals & rewards */}
      <section className="pt-6">
        <SectionHeader title="Deals & rewards" subtitle={dealsLabel} />
        <Rail>
          <Link
            to="/menu"
            className="flex w-64 shrink-0 snap-start items-center gap-3 rounded-3xl bg-[linear-gradient(120deg,hsl(var(--kota-green)),hsl(var(--kota-green-light)))] p-4 text-primary-foreground transition-transform active:scale-[0.98]"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-background/20">
              <Bike className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold leading-tight">Free delivery</span>
              <span className="block truncate text-xs opacity-90">On your first order today</span>
            </span>
          </Link>
          <Link
            to="/menu"
            className="flex w-64 shrink-0 snap-start items-center gap-3 rounded-3xl border border-border bg-card p-4 transition-transform active:scale-[0.98]"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-kota-green/10 text-kota-green">
              <Tag className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold leading-tight text-foreground">{dealsLabel}</span>
              <span className="block truncate text-xs text-muted-foreground">Fresh combos under R50</span>
            </span>
          </Link>
          {rewards.map((r) => (
            <Link
              key={r.id}
              to="/settings"
              className="flex w-64 shrink-0 snap-start items-center gap-3 rounded-3xl border border-kota-green/30 bg-kota-green/5 p-4 transition-transform active:scale-[0.98]"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-kota-green text-primary-foreground">
                <Gift className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold leading-tight text-foreground">
                  {r.reward_type === "percentage_discount"
                    ? `${r.reward_value}% off`
                    : r.reward_type === "fixed_discount"
                      ? `R${r.reward_value} off`
                      : r.reward_value}
                </span>
                <span className="block truncate text-xs text-muted-foreground">{r.description}</span>
              </span>
            </Link>
          ))}
        </Rail>
      </section>

      {/* Under R50 */}
      {underFifty.length > 0 && (
        <section className="pt-6">
          <SectionHeader title="Under R50" subtitle="Big flavour, small spend" to="/menu" />
          <Rail>
            {underFifty.map((item) => (
              <div
                key={`u50-${item.id}`}
                className="w-36 shrink-0 snap-start overflow-hidden rounded-3xl border border-border bg-card shadow-sm"
              >
                <Link to="/menu">
                  <SmartImage
                    src={itemImage(item)}
                    alt={item.name}
                    width={144}
                    height={96}
                    className="h-24 w-full object-cover"
                    wrapperClassName="h-24 w-full"
                  />
                </Link>
                <div className="p-3">
                  <p className="truncate text-xs font-semibold text-foreground">{item.name}</p>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-sm font-bold text-kota-green">
                      R{Number(item.price).toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={() => addToCart(item)}
                      aria-label={`Add ${item.name} to cart`}
                      className="grid h-7 w-7 place-items-center rounded-full bg-kota-green text-primary-foreground transition-transform active:scale-90"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </Rail>
        </section>
      )}

      {/* Near you */}
      {nearYou.length > 0 && (
        <section className="pt-6">
          <SectionHeader title="Near you" subtitle="Stores delivering to your area" />
          <div className="space-y-3 px-4">
            {nearYou.map((v) => (
              <Link
                key={`near-${v.id}`}
                to={v.slug ? `/vendor/${v.slug}/menu` : "/menu"}
                className="flex items-center gap-3 rounded-3xl border border-border bg-card p-3 transition-transform active:scale-[0.99]"
              >
                <SmartImage
                  src={vendorImage(v)}
                  alt={v.business_name}
                  width={56}
                  height={56}
                  fallbackSrc={categoryImage(v.business_name)}
                  className="h-14 w-14 object-cover"
                  wrapperClassName="h-14 w-14 shrink-0 rounded-2xl"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">{v.business_name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {[v.place, v.town].filter(Boolean).join(", ") || "Nearby"}
                  </p>
                  <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> 15-25 min
                    </span>
                    <span className="flex items-center gap-1">
                      <Bike className="h-3.5 w-3.5" /> R{(v.delivery_fee ?? 8).toFixed(2)}
                    </span>
                  </div>
                </div>
                <Badge
                  className={
                    v.is_load_shedding
                      ? "shrink-0 bg-muted text-muted-foreground hover:bg-muted"
                      : "shrink-0 bg-kota-green/10 text-kota-green hover:bg-kota-green/10"
                  }
                >
                  {v.is_load_shedding ? "Closed" : "Open now"}
                </Badge>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Your favourites */}
      {favourites.length > 0 && (
        <section className="pt-6">
          <SectionHeader title="Your favourites" subtitle="What you order most" />
          <Rail>
            {favourites.map((f, i) => (
              <div
                key={`fav-${f.id ?? f.name}-${i}`}
                className="w-40 shrink-0 snap-start overflow-hidden rounded-3xl border border-border bg-card shadow-sm"
              >
                <div className="relative">
                  <SmartImage
                    src={f.image || f.image_url || categoryImage(`${f.name} ${f.category ?? ""}`)}
                    alt={f.name ?? "Favourite"}
                    width={160}
                    height={104}
                    className="h-26 w-full object-cover"
                    wrapperClassName="h-24 w-full"
                  />
                  <span className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-card/90 text-kota-green">
                    <Heart className="h-3.5 w-3.5 fill-kota-green" />
                  </span>
                </div>
                <div className="p-3">
                  <p className="truncate text-sm font-semibold text-foreground">{f.name}</p>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-sm font-bold text-kota-green">
                      R{(Number(f.price) || 0).toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const id = f.id ?? f.name ?? "fav";
                        addItem({
                          id,
                          name: f.name ?? "Item",
                          price: Number(f.price) || 0,
                          image: f.image || f.image_url || "",
                          description: f.description || "",
                          category: f.category || "",
                        });
                        toast.success(`${f.name} added to cart`);
                      }}
                      aria-label={`Add ${f.name} to cart`}
                      className="grid h-7 w-7 place-items-center rounded-full bg-kota-green text-primary-foreground transition-transform active:scale-90"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </Rail>
        </section>
      )}

      {/* New on Kota Kings */}
      {newItems.length > 0 && (
        <section className="pt-6">
          <SectionHeader title="New on Kota Kings" subtitle="Just added by our stores" to="/menu" />
          <Rail>
            {newItems.map((item) => (
              <div
                key={`new-${item.id}`}
                className="w-40 shrink-0 snap-start overflow-hidden rounded-3xl border border-border bg-card shadow-sm"
              >
                <div className="relative">
                  <Link to="/menu">
                    <SmartImage
                      src={itemImage(item)}
                      alt={item.name}
                      width={160}
                      height={104}
                      className="h-26 w-full object-cover"
                      wrapperClassName="h-24 w-full"
                    />
                  </Link>
                  <Badge className="absolute left-2 top-2 gap-1 bg-kota-green text-primary-foreground hover:bg-kota-green">
                    <Sparkles className="h-3 w-3" /> New
                  </Badge>
                </div>
                <div className="p-3">
                  <p className="truncate text-sm font-semibold text-foreground">{item.name}</p>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-sm font-bold text-kota-green">
                      R{Number(item.price).toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={() => addToCart(item)}
                      aria-label={`Add ${item.name} to cart`}
                      className="grid h-7 w-7 place-items-center rounded-full bg-kota-green text-primary-foreground transition-transform active:scale-90"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </Rail>
        </section>
      )}
    </div>
  );
};

export default MobileHome;
