import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, Star, Bike, Clock, ChevronRight, Zap, Bell, SlidersHorizontal, LogIn, LogOut } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useApprovedVendors } from "@/hooks/useApprovedVendors";
import { supabase } from "@/integrations/supabase/cloudClient";
import { Badge } from "@/components/ui/badge";
import ResumeCard from "@/components/home/ResumeCard";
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
}

interface MobileHomeProps {
  heroSrc: string;
}

const MobileHome = ({ heroSrc }: MobileHomeProps) => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { vendors, loading: vendorsLoading } = useApprovedVendors();
  const [categories, setCategories] = useState<string[]>([]);
  const [storeId, setStoreId] = useState<string | null>(null);
  const [storeResolved, setStoreResolved] = useState(false);
  const [items, setItems] = useState<MenuItem[]>([]);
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
        .select("id,name,price,category,image_url,rating,preparation_time")
        .eq("is_available", true)
        .order("rating", { ascending: false })
        .limit(20);
      if (storeId) query = query.eq("vendor_id", storeId);
      const { data } = await query;
      if (!active) return;
      setItems((data as MenuItem[]) || []);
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

  // Pick a real photo of that category from the store's own menu when available
  const itemsByCategory = (cat: string) =>
    items.find(
      (it) => (it.category || "").toLowerCase() === cat.toLowerCase() && firstImage(it.image_url)
    );

  const tileImage = (cat: string) =>
    firstImage(itemsByCategory(cat)?.image_url ?? null) ||
    categoryPhotos[(cat || "").toLowerCase()] ||
    categoryImage(cat);

  // Store card photo: the store's own logo, else a real dish photo from its menu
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


  return (
    <div className="md:hidden bg-background pb-2">
      {/* Green header */}
      <header
        className="relative z-30 rounded-b-[28px] bg-[linear-gradient(160deg,hsl(var(--kota-green)),hsl(var(--kota-green-light)))] px-4 pb-6 shadow-[0_12px_30px_-20px_hsl(var(--kota-green))]"
        style={{ paddingTop: "calc(max(env(safe-area-inset-top, 0px), 28px) + 1rem)" }}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to={user ? "/settings" : "/auth"}
              aria-label="Account"
              className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full bg-background/20 text-base font-bold text-primary-foreground ring-2 ring-primary-foreground/40"
            >
              {(firstName || "K").charAt(0).toUpperCase()}
            </Link>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium uppercase tracking-wide text-primary-foreground/70">
                {selectedStore ? "Ordering from" : "Welcome"}
              </p>
              <p className="truncate text-lg font-bold leading-tight text-primary-foreground">
                {firstName ? `Hello ${firstName}` : "Hello there"}
              </p>
              <button
                type="button"
                onClick={() => {
                  if (!user) return navigate("/auth");
                  document.getElementById("featured-stores")?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className="block max-w-full truncate text-left text-xs text-primary-foreground/80 underline-offset-2 active:underline"
              >
                {selectedStore
                  ? `${selectedStore.business_name}${selectedStore.place ? ` · ${selectedStore.place}` : ""}`
                  : "Choose your store"}
              </button>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              to={user ? "/receipts" : "/auth"}
              aria-label="Notifications"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-background/20 ring-1 ring-primary-foreground/30"
            >
              <Bell className="h-5 w-5 text-primary-foreground" />
            </Link>
            {user ? (
              <button
                type="button"
                onClick={signOut}
                className="flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-background/20 px-3 text-xs font-semibold text-primary-foreground ring-1 ring-primary-foreground/30 transition-transform active:scale-95"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            ) : (
              <Link
                to="/auth"
                className="flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-background/20 px-3 text-xs font-semibold text-primary-foreground ring-1 ring-primary-foreground/30 transition-transform active:scale-95"
              >
                <LogIn className="h-4 w-4" />
                Sign in
              </Link>
            )}
          </div>
        </div>



        {/* Search + filter */}
        <div className="mt-5 flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/menu?focus=1")}
            className="flex flex-1 items-center gap-2 rounded-full bg-card px-4 py-3.5 text-left text-sm text-muted-foreground shadow-[0_6px_16px_-10px_hsl(var(--foreground)/0.4)]"
          >
            <Search className="h-4 w-4" />
            Search food...
          </button>
          <button
            type="button"
            onClick={() => navigate("/menu?filter=1")}
            aria-label="Filter menu"
            className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-card text-kota-green shadow-[0_10px_20px_-12px_hsl(var(--foreground)/0.6)] transition-transform active:scale-95"
          >
            <SlidersHorizontal className="h-5 w-5" />
          </button>
        </div>


        {/* Circular food categories */}
        <div className="-mx-4 mt-6 flex gap-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {(categories.length ? categories : FALLBACK_CATEGORIES).map((cat) => (
            <Link key={`img-${cat}`} to={`/menu?category=${encodeURIComponent(cat)}`} className="w-[68px] shrink-0 text-center">
              <span className="block overflow-hidden rounded-full border-2 border-primary-foreground/70 bg-card shadow-[0_8px_18px_-10px_hsl(var(--foreground)/0.5)] transition-transform active:scale-95">
                <SmartImage
                  src={tileImage(cat)}
                  alt={cat}
                  width={68}
                  height={68}
                  className="h-[68px] w-[68px] object-cover"
                  wrapperClassName="h-[68px] w-[68px] rounded-full"
                />
              </span>
              <span className="mt-1.5 block truncate text-xs font-semibold text-primary-foreground">{cat}</span>
            </Link>
          ))}
        </div>

      </header>

      <ResumeCard />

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

        <div className="flex items-center justify-between px-4 pb-3">
          <h2 className="text-base font-semibold text-foreground">Featured stores</h2>
          <Link to="/settings" className="text-sm font-medium text-kota-green">
            Change store
          </Link>
        </div>
        {vendorsLoading ? (
          <div className="flex gap-3 overflow-hidden px-4">
            {[0, 1].map((i) => (
              <div key={i} className="h-40 w-64 shrink-0 animate-pulse rounded-3xl bg-muted" />
            ))}
          </div>
        ) : vendors.length === 0 ? (
          <p className="px-4 text-sm text-muted-foreground">No stores available yet.</p>
        ) : (
          <div className="flex gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {vendors.map((v) => (
              <Link
                key={v.id}
                to={v.slug ? `/vendor/${v.slug}/menu` : "/menu"}
                className="w-64 shrink-0 overflow-hidden rounded-3xl border border-border bg-card shadow-sm active:scale-[0.98] transition-transform"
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
          </div>
        )}
      </section>

      {/* Promo banner */}
      <section className="px-4 pt-6">
        <Link
          to="/menu"
          className="flex items-center gap-4 overflow-hidden rounded-3xl bg-[linear-gradient(120deg,hsl(var(--kota-green)),hsl(var(--kota-green-light)))] p-4 text-primary-foreground active:scale-[0.99] transition-transform"
        >
          <div className="min-w-0 flex-1">
            <p className="text-base font-bold leading-tight">Free delivery on your first order</p>
            <p className="mt-1 text-xs opacity-90">Order from any store near you today</p>
          </div>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-background/20">
            <Bike className="h-5 w-5" />
          </span>
        </Link>
      </section>

      {/* Popular right now */}
      <section className="pt-6">
        <div className="flex items-center justify-between px-4 pb-3">
          <h2 className="text-base font-semibold text-foreground">Popular right now</h2>
          <Link to="/menu" className="text-sm font-medium text-kota-green">See all</Link>
        </div>
        {itemsLoading ? (
          <div className="flex gap-3 px-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-44 w-40 shrink-0 animate-pulse rounded-3xl bg-muted" />
            ))}
          </div>
        ) : (
          <div className="flex gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {popularItems.map((item, i) => (
              <Link
                key={item.id}
                to="/menu"
                className="w-40 shrink-0 overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition-transform active:scale-[0.98]"
              >
                <SmartImage
                  src={itemImage(item)}
                  alt={item.name}
                  width={160}
                  height={112}
                  className="h-28 w-full object-cover"
                  wrapperClassName="h-28 w-full"
                />
                <div className="p-3">
                  <p className="truncate text-sm font-semibold text-foreground">{item.name}</p>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-sm font-bold text-kota-green">R{Number(item.price).toFixed(2)}</span>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Star className="h-3.5 w-3.5 fill-kota-green text-kota-green" />
                      {item.rating ? Number(item.rating).toFixed(1) : "New"}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Recommended for you */}
      <section className="px-4 pt-6">
        <div className="flex items-center justify-between pb-3">
          <h2 className="text-base font-semibold text-foreground">Recommended for you</h2>
          <Link to="/menu" className="text-sm font-medium text-kota-green">See all</Link>
        </div>
        <div className="space-y-3">
          {recommendedItems.map((item, i) => (
            <Link
              key={item.id}
              to="/menu"
              className="flex items-center gap-3 rounded-3xl border border-border bg-card p-3 transition-transform active:scale-[0.99]"
            >
              <SmartImage
                src={itemImage(item)}
                alt={item.name}
                width={64}
                height={64}
                className="h-16 w-16 object-cover"
                wrapperClassName="h-16 w-16 shrink-0 rounded-2xl"
              />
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
              <span className="shrink-0 text-sm font-bold text-kota-green">R{Number(item.price).toFixed(2)}</span>
            </Link>
          ))}
        </div>
      </section>

    </div>
  );
};

export default MobileHome;
