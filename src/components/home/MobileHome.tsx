import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, Star, MapPin, Bike, Heart, Clock, ChevronRight, Zap } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useApprovedVendors } from "@/hooks/useApprovedVendors";
import { supabase } from "@/integrations/supabase/cloudClient";
import AnimatedOrderStartButton from "@/components/AnimatedOrderStartButton";
import { Badge } from "@/components/ui/badge";

const FALLBACK_CATEGORIES = ["Kotas", "Burgers", "Chips", "Drinks", "Extras"];

interface MobileHomeProps {
  heroSrc: string;
}

const MobileHome = ({ heroSrc }: MobileHomeProps) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { vendors, loading: vendorsLoading } = useApprovedVendors();
  const [categories, setCategories] = useState<string[]>([]);
  const [storeId, setStoreId] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      const { data: profile } = await supabase
        .from("profiles")
        .select("nearest_shop")
        .eq("user_id", user.id)
        .maybeSingle();
      if (profile?.nearest_shop) setStoreId(profile.nearest_shop);
    };
    load();
  }, [user]);

  useEffect(() => {
    const loadCategories = async () => {
      let query = supabase.from("menu_items").select("category").eq("is_available", true);
      if (storeId) query = query.eq("vendor_id", storeId);
      const { data } = await query;
      const unique = Array.from(
        new Set((data || []).map((r: { category: string | null }) => r.category).filter(Boolean) as string[])
      );
      setCategories(unique.length ? unique : FALLBACK_CATEGORIES);
    };
    loadCategories();
  }, [storeId]);

  const firstName =
    (user?.user_metadata?.full_name as string | undefined)?.split(" ")[0] ||
    user?.email?.split("@")[0] ||
    null;

  const selectedStore = vendors.find((v) => v.id === storeId);

  const perks = [
    { icon: Heart, title: "Made with love", text: "Fresh quality ingredients" },
    { icon: Clock, title: "Fresh & fast", text: "Ready in minutes" },
    { icon: MapPin, title: "Local favourite", text: "Township authentic" },
  ];

  return (
    <div className="md:hidden bg-background pb-28">
      {/* Header */}
      <header className="px-4 pt-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">
              {firstName ? `Hi ${firstName}` : "Hi there"}
            </p>
            <div className="flex items-center gap-1 text-base font-semibold text-foreground truncate">
              <MapPin className="h-4 w-4 shrink-0 text-kota-green" />
              <span className="truncate">
                {selectedStore
                  ? `${selectedStore.business_name}${selectedStore.place ? ` · ${selectedStore.place}` : ""}`
                  : "Choose your store"}
              </span>
            </div>
          </div>
          {user ? (
            <Link
              to="/settings"
              className="h-10 w-10 shrink-0 rounded-full bg-kota-green/10 text-kota-green grid place-items-center font-semibold"
              aria-label="Account"
            >
              {(firstName || "K").charAt(0).toUpperCase()}
            </Link>
          ) : (
            <Link
              to="/auth"
              className="shrink-0 rounded-full bg-kota-green px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              Sign in
            </Link>
          )}
        </div>
      </header>

      {/* Search */}
      <div className="px-4">
        <button
          type="button"
          onClick={() => navigate("/menu")}
          className="flex w-full items-center gap-2 rounded-2xl border border-border bg-muted/60 px-4 py-3 text-left text-sm text-muted-foreground"
        >
          <Search className="h-4 w-4" />
          Search kotas, chips, drinks...
        </button>
      </div>

      {/* Promo banner */}
      <section className="px-4 pt-4">
        <div className="relative overflow-hidden rounded-3xl shadow-[var(--shadow-food)]">
          <img
            src={heroSrc}
            alt="Freshly made kota"
            className="h-44 w-full object-cover"
            loading="eager"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-4">
            <Badge className="mb-2 bg-kota-green-light text-kota-brown hover:bg-kota-green-light">
              Today's special
            </Badge>
            <h1 className="text-xl font-bold leading-snug text-primary-foreground">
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

      {/* Categories */}
      <section className="pt-6">
        <div className="flex items-center justify-between px-4 pb-3">
          <h2 className="text-base font-semibold text-foreground">Categories</h2>
          <Link to="/menu" className="text-sm font-medium text-kota-green">
            See all
          </Link>
        </div>
        <div className="flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {(categories.length ? categories : FALLBACK_CATEGORIES).map((cat) => (
            <Link
              key={cat}
              to="/menu"
              className="shrink-0 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-foreground shadow-sm active:scale-95 transition-transform"
            >
              {cat}
            </Link>
          ))}
        </div>
      </section>

      {/* Featured stores */}
      <section className="pt-6">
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
                <div className="relative h-24 bg-[image:var(--gradient-warm)]">
                  {v.logo_url ? (
                    <img src={v.logo_url} alt={v.business_name} className="h-full w-full object-cover" loading="lazy" />
                  ) : (
                    <div className="grid h-full place-items-center text-2xl font-bold text-kota-green">
                      {v.business_name.charAt(0)}
                    </div>
                  )}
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

      {/* Perks */}
      <section className="px-4 pt-6">
        <h2 className="pb-3 text-base font-semibold text-foreground">Why Kota Kings</h2>
        <div className="grid grid-cols-3 gap-2">
          {perks.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-border bg-card p-3 text-center">
              <span className="mx-auto mb-2 grid h-9 w-9 place-items-center rounded-full bg-kota-green/10 text-kota-green">
                <Icon className="h-4 w-4" />
              </span>
              <p className="text-xs font-semibold leading-tight text-foreground">{title}</p>
              <p className="mt-1 text-[11px] leading-tight text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="flex flex-col items-center gap-3 px-4 pt-8">
        <p className="text-center text-sm text-muted-foreground">
          Hungry? Your kota is minutes away.
        </p>
        <AnimatedOrderStartButton />
      </section>
    </div>
  );
};

export default MobileHome;
