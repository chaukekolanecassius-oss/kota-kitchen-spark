import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { Search as SearchIcon, MapPin, Star, Clock, ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/cloudClient";

interface Vendor {
  id: string;
  business_name: string;
  slug: string;
  place: string | null;
  logo_url: string | null;
  banner_url: string | null;
  hero_url: string | null;
  category: string | null;
  rating: number | null;
  rating_count: number | null;
}

interface MenuItem {
  id: string;
  name: string;
  price: number;
  image_url: string | null;
  preparation_time: number | null;
  rating: number | null;
  vendor_id: string;
  vendors?: { slug: string; business_name: string } | null;
}

const CATEGORIES = ["All", "Kota", "Combos", "Drinks", "Sides", "Popular"];

const MobileHome = () => {
  const { user, profile } = useAuth();
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [popular, setPopular] = useState<MenuItem[]>([]);
  const [activeCat, setActiveCat] = useState("All");

  useEffect(() => {
    (async () => {
      const [{ data: v }, { data: m }] = await Promise.all([
        supabase
          .from("vendors")
          .select("id,business_name,slug,place,logo_url,banner_url,hero_url,category,rating,rating_count")
          .eq("status", "approved")
          .order("rating", { ascending: false })
          .limit(8),
        supabase
          .from("menu_items")
          .select("id,name,price,image_url,preparation_time,rating,vendor_id,vendors(slug,business_name)")
          .eq("is_available", true)
          .order("rating", { ascending: false })
          .limit(8),
      ]);
      setVendors((v as Vendor[]) || []);
      setPopular((m as unknown as MenuItem[]) || []);
    })();
  }, []);

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  })();

  const firstName = (profile?.full_name || user?.email?.split("@")[0] || "friend").split(" ")[0];

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Hero header */}
      <header
        className="bg-gradient-to-br from-kota-red to-kota-yellow text-white px-5 pb-6 rounded-b-3xl shadow-[var(--shadow-food)]"
        style={{ paddingTop: "calc(env(safe-area-inset-top) + 16px)" }}
      >
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-1 text-xs opacity-95">
            <MapPin className="h-3.5 w-3.5" />
            <span className="truncate max-w-[200px]">
              Deliver to: {profile?.nearest_shop ? "Your selected store" : "Tap to choose"}
            </span>
          </div>
          <Link
            to="/settings"
            className="h-9 w-9 rounded-full bg-white/20 backdrop-blur flex items-center justify-center text-sm font-bold"
            aria-label="Profile"
          >
            {firstName[0]?.toUpperCase()}
          </Link>
        </div>

        <h1 className="text-2xl font-bold leading-tight mt-2">
          {greeting},<br />
          <span className="font-extrabold">{firstName} 👋</span>
        </h1>
        <p className="text-sm opacity-90 mt-1">What are you craving today?</p>

        {/* Search */}
        <Link to="/search" className="block mt-4">
          <div className="bg-white rounded-full px-4 py-3 flex items-center gap-2 shadow-md">
            <SearchIcon className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Search kotas, stores, drinks...</span>
          </div>
        </Link>
      </header>

      {/* Categories */}
      <section className="px-2 mt-5">
        <div className="flex gap-2 overflow-x-auto px-3 pb-1 -mx-2 scrollbar-none">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setActiveCat(c)}
              className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                activeCat === c
                  ? "bg-primary text-primary-foreground shadow-[var(--shadow-food)]"
                  : "bg-muted text-foreground"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </section>

      {/* Featured vendors */}
      <section className="mt-6 px-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold">Featured stores</h2>
          <Link to="/menu" className="text-xs text-primary font-semibold flex items-center">
            See all <ChevronRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="flex gap-3 overflow-x-auto -mx-5 px-5 pb-2 scrollbar-none">
          {vendors.length === 0
            ? Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex-shrink-0 w-[260px] h-[180px] rounded-2xl bg-muted animate-pulse" />
              ))
            : vendors.map((v) => {
                const img = v.banner_url || v.hero_url || v.logo_url;
                return (
                  <Link key={v.id} to={`/vendor/${v.slug}/menu`} className="flex-shrink-0 w-[260px]">
                    <Card className="overflow-hidden rounded-2xl border-0 shadow-[var(--shadow-card)]">
                      <div className="h-[130px] bg-muted relative">
                        {img && (
                          <img src={img} alt={v.business_name} className="h-full w-full object-cover" loading="lazy" />
                        )}
                        {(v.rating ?? 0) > 0 && (
                          <div className="absolute top-2 right-2 bg-white/95 rounded-full px-2 py-0.5 text-xs font-bold flex items-center gap-1">
                            <Star className="h-3 w-3 fill-accent text-accent" />
                            {Number(v.rating).toFixed(1)}
                          </div>
                        )}
                      </div>
                      <div className="p-3">
                        <p className="font-semibold truncate">{v.business_name}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {v.place || v.category || "Store"}
                        </p>
                      </div>
                    </Card>
                  </Link>
                );
              })}
        </div>
      </section>

      {/* Popular meals */}
      <section className="mt-6 px-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold">Popular meals</h2>
          <Link to="/menu" className="text-xs text-primary font-semibold flex items-center">
            See all <ChevronRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {popular.length === 0
            ? Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="aspect-[3/4] rounded-2xl bg-muted animate-pulse" />
              ))
            : popular.map((m) => (
                <Link
                  key={m.id}
                  to={m.vendors?.slug ? `/vendor/${m.vendors.slug}/menu` : "/menu"}
                >
                  <Card className="overflow-hidden rounded-2xl border-0 shadow-[var(--shadow-card)] h-full">
                    <div className="aspect-square bg-muted">
                      {m.image_url && (
                        <img src={m.image_url} alt={m.name} className="h-full w-full object-cover" loading="lazy" />
                      )}
                    </div>
                    <div className="p-3">
                      <p className="font-semibold text-sm truncate">{m.name}</p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {m.vendors?.business_name || ""}
                      </p>
                      <div className="flex items-center justify-between mt-1.5">
                        <span className="text-sm font-bold text-primary">
                          R{Number(m.price).toFixed(2)}
                        </span>
                        {m.preparation_time && (
                          <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                            <Clock className="h-3 w-3" />
                            {m.preparation_time}m
                          </span>
                        )}
                      </div>
                    </div>
                  </Card>
                </Link>
              ))}
        </div>
      </section>
    </div>
  );
};

export default MobileHome;
