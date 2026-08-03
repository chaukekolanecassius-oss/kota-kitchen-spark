import { Link, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { Search, ChevronRight, ChevronDown, Star, Bell, Settings as SettingsIcon, MapPin, LogOut, LogIn } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import heroImage from "@/assets/hero-kota-final.jpg";
import TypewriterText from "@/components/TypewriterText";
import AnimatedOrderStartButton from "@/components/AnimatedOrderStartButton";
import HomeBottomNav from "@/components/HomeBottomNav";
import { supabase } from "@/integrations/supabase/cloudClient";

import menuKota from "@/assets/menu-kota.jpg";
import menuChips from "@/assets/menu-chips.jpg";
import gourmetBurgers from "@/assets/gourmet-burgers.jpg";
import menuCoke from "@/assets/menu-coke.jpg";
import loadedKotaSpecial from "@/assets/loaded-kota-special.jpg";
import loadedChipsCombo from "@/assets/loaded-chips-combo.jpg";
import doubleKotaSpecial from "@/assets/double-kota-special.jpg";

interface PopularItem {
  id: string;
  name: string;
  image: string;
  rating: string;
  price?: number;
}

const fallbackPopular: PopularItem[] = [
  { id: "f1", name: "Loaded Kota Special", image: loadedKotaSpecial, rating: "4.9" },
  { id: "f2", name: "Loaded Chips Combo", image: loadedChipsCombo, rating: "4.7" },
  { id: "f3", name: "Double Kota Special", image: doubleKotaSpecial, rating: "4.8" },
];

const Index = () => {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();

  const [vendorHeroUrl, setVendorHeroUrl] = useState<string | null>(null);
  const [storeName, setStoreName] = useState<string | null>(null);
  const [storePlace, setStorePlace] = useState<string | null>(null);
  const [popular, setPopular] = useState<PopularItem[]>(fallbackPopular);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const fetchVendorHero = async () => {
      if (!user) return;

      // Get user's selected store from profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('nearest_shop')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!profile?.nearest_shop) return;

      // Fetch vendor's hero_url
      const { data: vendor } = await supabase
        .from('vendors')
        .select('hero_url, business_name, place, town')
        .eq('id', profile.nearest_shop)
        .eq('status', 'approved')
        .maybeSingle();

      if (vendor?.hero_url) setVendorHeroUrl(vendor.hero_url);
      if (vendor?.business_name) setStoreName(vendor.business_name);
      if (vendor?.place || vendor?.town) setStorePlace(vendor.place || vendor.town);

      // Popular items from the selected store
      const { data: items } = await supabase
        .from('menu_items')
        .select('id, name, image_url, rating, price')
        .eq('vendor_id', profile.nearest_shop)
        .eq('is_available', true)
        .order('rating', { ascending: false })
        .limit(6);

      if (items && items.length > 0) {
        setPopular(
          items.map((item, i) => ({
            id: item.id,
            name: item.name,
            image: item.image_url || fallbackPopular[i % fallbackPopular.length].image,
            rating: Number(item.rating ?? 0).toFixed(1),
            price: Number(item.price),
          }))
        );
      }
    };

    fetchVendorHero();
  }, [user]);

  const categories = [
    { name: "Kotas", image: menuKota },
    { name: "Chips", image: menuChips },
    { name: "Burgers", image: gourmetBurgers },
    { name: "Drinks", image: menuCoke },
  ];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(query.trim() ? `/menu?search=${encodeURIComponent(query.trim())}` : "/menu");
  };

  return (
    <div className="min-h-screen bg-background pb-24 md:pb-10">
      <div className="mx-auto w-full max-w-3xl px-4 pt-4 md:max-w-5xl md:px-8 md:pt-6">
        {/* Header */}
        <header className="flex items-center justify-between">
          <Link to="/" className="text-xl font-extrabold tracking-tight text-foreground md:text-2xl">
            KOTA <span className="text-kota-red">KINGS</span>
          </Link>
          <div className="flex items-center gap-1">
            <Link
              to="/push-notifications"
              aria-label="Notifications"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Bell className="h-4.5 w-4.5" aria-hidden="true" />
            </Link>
            <Link
              to="/settings"
              aria-label="Settings"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <SettingsIcon className="h-4.5 w-4.5" aria-hidden="true" />
            </Link>
            {!loading && user && (
              <button
                type="button"
                onClick={signOut}
                aria-label="Sign out"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <LogOut className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
            )}
            {!loading && !user && (
              <Link
                to="/auth"
                aria-label="Sign in"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <LogIn className="h-4.5 w-4.5" aria-hidden="true" />
              </Link>
            )}
          </div>
        </header>

        {/* Deliver to */}
        <Link
          to="/settings"
          className="mt-4 inline-flex max-w-full items-center gap-2 rounded-2xl px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Change delivery location"
        >
          <MapPin className="h-4 w-4 shrink-0 text-kota-red" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Deliver to
            </span>
            <span className="flex items-center gap-1 text-sm font-bold text-foreground">
              <span className="truncate">
                {storeName ? `${storeName}${storePlace ? ` – ${storePlace}` : ""}` : "Select your store"}
              </span>
              <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </span>
          </span>
        </Link>

        {/* Search */}
        <form onSubmit={handleSearch} role="search" className="mt-3">
          <label htmlFor="home-search" className="sr-only">
            Search for meals or items
          </label>
          <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-[var(--shadow-card)] focus-within:ring-2 focus-within:ring-ring">
            <Search className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <input
              id="home-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for meals or items"
              className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
          </div>
        </form>

        {/* Promo banner */}
        <section className="mt-4 overflow-hidden rounded-3xl bg-[image:var(--gradient-warm)] shadow-[var(--shadow-food)]">
          <div className="flex items-center justify-between gap-4 p-5 md:p-7">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-primary-foreground/80">
                Limited time offer
              </p>
              <h2 className="mt-1 text-xl font-extrabold leading-tight text-primary-foreground md:text-3xl">
                <TypewriterText />
              </h2>
              <p className="mt-1 text-xs text-primary-foreground/85 md:text-sm">
                Fresh kotas, chips and burgers delivered fast.
              </p>
              <Link
                to="/order"
                className="mt-3 inline-flex min-h-[40px] items-center gap-1 rounded-full bg-background px-4 py-2 text-xs font-bold text-foreground transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:text-sm"
              >
                Order now <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <img
              src={vendorHeroUrl || heroImage}
              alt="Loaded kota with chips"
              fetchPriority="high"
              decoding="async"
              className="h-28 w-28 shrink-0 rounded-2xl object-cover shadow-lg md:h-44 md:w-44"
            />
          </div>
        </section>

        {/* Categories */}
        <div className="mt-7 flex items-center justify-between">
          <h2 className="text-lg font-bold text-foreground md:text-xl">Categories</h2>
          <Link to="/menu" className="text-sm font-semibold text-kota-red focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            See all
          </Link>
        </div>
        <ul className="mt-3 -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:grid md:grid-cols-4 md:px-0">
          {categories.map((cat) => (
            <li key={cat.name} className="w-20 shrink-0 snap-start md:w-auto">
              <Link
                to={`/menu?category=${encodeURIComponent(cat.name)}`}
                className="group flex flex-col items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-2xl"
              >
                <div className="aspect-square w-full overflow-hidden rounded-full border border-border bg-muted shadow-[var(--shadow-card)] md:rounded-2xl">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                  />
                </div>
                <span className="text-xs font-semibold text-foreground md:text-sm">{cat.name}</span>
              </Link>
            </li>
          ))}
        </ul>

        {/* Popular near you */}
        <div className="mt-7 flex items-center justify-between">
          <h2 className="text-lg font-bold text-foreground md:text-xl">Popular Near You</h2>
          <Link to="/menu" className="text-sm font-semibold text-kota-red focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            See all
          </Link>
        </div>
        <ul className="mt-3 -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:px-0">
          {popular.map((item) => (
            <li key={item.id} className="w-40 shrink-0 snap-start md:w-auto">
              <Link
                to="/menu"
                className="group block overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)] transition-all hover:shadow-[var(--shadow-food)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="aspect-square w-full overflow-hidden bg-muted">
                  <img
                    src={item.image}
                    alt={item.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-3">
                  <p className="line-clamp-2 text-xs font-semibold leading-snug text-foreground md:text-sm">
                    {item.name}
                  </p>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                      <Star className="h-3 w-3 fill-kota-yellow text-kota-yellow" aria-hidden="true" />
                      {item.rating}
                    </span>
                    {item.price !== undefined && (
                      <span className="text-xs font-bold text-kota-red">R{item.price.toFixed(2)}</span>
                    )}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>

        {/* CTA */}
        <section className="mt-7 rounded-3xl bg-[image:var(--gradient-warm)] p-6 text-center shadow-[var(--shadow-food)] md:p-10">
          <h2 className="text-xl font-extrabold text-primary-foreground md:text-3xl">
            Ready for the Best Kota?
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-primary-foreground/90 md:text-lg">
            Don't wait - your taste buds are calling! Order now and taste why we're the best.
          </p>
          <div className="mt-5 flex justify-center">
            <AnimatedOrderStartButton />
          </div>
        </section>
      </div>

      <HomeBottomNav />
    </div>
  );
};

export default Index;
