import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { Search, ChevronRight, Star } from "lucide-react";
import AnimatedGlowButton from "@/components/AnimatedGlowButton";
import AnimatedHeart from "@/components/AnimatedHeart";
import AnimatedClock from "@/components/AnimatedClock";
import AnimatedLocationPin from "@/components/AnimatedLocationPin";
import { useAuth } from "@/hooks/useAuth";
import heroImage from "@/assets/hero-kota-final.jpg";
import TypewriterText from "@/components/TypewriterText";
import AnimatedOrderStartButton from "@/components/AnimatedOrderStartButton";
import { supabase } from "@/integrations/supabase/cloudClient";

import menuKota from "@/assets/menu-kota.jpg";
import menuChips from "@/assets/menu-chips.jpg";
import gourmetBurgers from "@/assets/gourmet-burgers.jpg";
import menuCoke from "@/assets/menu-coke.jpg";
import loadedKotaSpecial from "@/assets/loaded-kota-special.jpg";
import loadedChipsCombo from "@/assets/loaded-chips-combo.jpg";
import doubleKotaSpecial from "@/assets/double-kota-special.jpg";

const Index = () => {
  const { user, loading, signOut } = useAuth();

  const [vendorHeroUrl, setVendorHeroUrl] = useState<string | null>(null);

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
        .select('hero_url')
        .eq('id', profile.nearest_shop)
        .eq('status', 'approved')
        .maybeSingle();

      if (vendor?.hero_url) {
        setVendorHeroUrl(vendor.hero_url);
      }
    };

    fetchVendorHero();
  }, [user]);

  const features = [
    {
      icon: <AnimatedHeart className="h-5 w-5" />,
      title: "Made with Love",
      description: "Fresh, quality ingredients in every kota",
    },
    {
      icon: <AnimatedClock className="h-5 w-5" />,
      title: "Fresh & Fast",
      description: "Quick service, never compromising on taste",
    },
    {
      icon: <AnimatedLocationPin className="h-5 w-5" />,
      title: "Local Favorite",
      description: "Proudly serving our township community",
    },
  ];

  const categories = [
    { name: "Kotas", image: menuKota },
    { name: "Chips", image: menuChips },
    { name: "Burgers", image: gourmetBurgers },
    { name: "Drinks", image: menuCoke },
  ];

  const popular = [
    { name: "Loaded Kota Special", image: loadedKotaSpecial, rating: "4.9" },
    { name: "Loaded Chips Combo", image: loadedChipsCombo, rating: "4.7" },
    { name: "Double Kota Special", image: doubleKotaSpecial, rating: "4.8" },
  ];

  return (
    <div className="min-h-screen bg-background pb-10">
      <div className="mx-auto w-full max-w-3xl px-4 pt-4 md:max-w-5xl md:px-8 md:pt-6">
        {/* Hero card */}
        <section className="relative overflow-hidden rounded-3xl shadow-[var(--shadow-food)]">
          <img
            src={vendorHeroUrl || heroImage}
            alt="Delicious Kota Sandwich"
            className="h-[46vh] min-h-[300px] w-full object-cover md:h-[60vh]"
            fetchPriority="high"
            loading="eager"
            width="1920"
            height="1080"
            decoding="sync"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/20" />

          <div className="absolute inset-x-0 bottom-0 p-5 md:p-10">
            <h1 className="mb-5 text-2xl font-extrabold leading-tight text-white md:text-4xl lg:text-5xl">
              <TypewriterText />
            </h1>
            <div className="flex flex-wrap items-center gap-3 md:gap-4">
              <Link to="/order">
                <AnimatedGlowButton variant="primary">Order Now</AnimatedGlowButton>
              </Link>
              <Link to="/menu">
                <AnimatedGlowButton variant="secondary">View Menu</AnimatedGlowButton>
              </Link>
              {!loading && user && (
                <AnimatedGlowButton variant="primary" onClick={signOut}>
                  Sign Out
                </AnimatedGlowButton>
              )}
              {!loading && !user && (
                <Link to="/auth">
                  <AnimatedGlowButton variant="secondary">Sign In</AnimatedGlowButton>
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* Search */}
        <Link
          to="/menu"
          className="mt-4 flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3.5 shadow-[var(--shadow-card)] transition-all hover:shadow-[var(--shadow-food)] active:scale-[0.99]"
        >
          <Search className="h-5 w-5 shrink-0 text-muted-foreground" />
          <span className="truncate text-sm text-muted-foreground">Search for meals or items</span>
        </Link>

        {/* Promo banner */}
        <Link
          to="/menu"
          className="mt-4 flex items-center justify-between gap-4 overflow-hidden rounded-3xl bg-[image:var(--gradient-warm)] p-5 shadow-[var(--shadow-food)] transition-transform active:scale-[0.99]"
        >
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-primary-foreground/80">
              Limited time offer
            </p>
            <p className="mt-1 text-xl font-extrabold leading-tight text-primary-foreground md:text-3xl">
              Fresh Kotas,
              <br />
              straight to you
            </p>
            <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-background px-3 py-1.5 text-xs font-bold text-foreground">
              Order now <ChevronRight className="h-3.5 w-3.5" />
            </span>
          </div>
          <img
            src={menuKota}
            alt="Loaded kota"
            loading="lazy"
            className="h-24 w-24 shrink-0 rounded-2xl object-cover shadow-lg md:h-36 md:w-36"
          />
        </Link>

        {/* Categories */}
        <div className="mt-7 flex items-center justify-between">
          <h2 className="text-lg font-bold text-foreground md:text-xl">Categories</h2>
          <Link to="/menu" className="text-sm font-semibold text-kota-red">
            See all
          </Link>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-3 md:gap-5">
          {categories.map((cat) => (
            <Link key={cat.name} to="/menu" className="group flex flex-col items-center gap-2">
              <div className="aspect-square w-full overflow-hidden rounded-2xl border border-border bg-muted shadow-[var(--shadow-card)]">
                <img
                  src={cat.image}
                  alt={cat.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                />
              </div>
              <span className="text-xs font-semibold text-foreground md:text-sm">{cat.name}</span>
            </Link>
          ))}
        </div>

        {/* Popular near you */}
        <div className="mt-7 flex items-center justify-between">
          <h2 className="text-lg font-bold text-foreground md:text-xl">Popular Near You</h2>
          <Link to="/menu" className="text-sm font-semibold text-kota-red">
            See all
          </Link>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-3 md:gap-5">
          {popular.map((item) => (
            <Link
              key={item.name}
              to="/menu"
              className="group overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)] transition-all hover:shadow-[var(--shadow-food)]"
            >
              <div className="aspect-square w-full overflow-hidden bg-muted">
                <img
                  src={item.image}
                  alt={item.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-2 md:p-3">
                <p className="line-clamp-2 text-xs font-semibold leading-snug text-foreground md:text-sm">
                  {item.name}
                </p>
                <span className="mt-1 flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                  <Star className="h-3 w-3 fill-kota-yellow text-kota-yellow" />
                  {item.rating}
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* Why Kota Kings */}
        <h2 className="mt-7 text-lg font-bold text-foreground md:text-xl">Why Kota Kings</h2>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-5">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-card)] md:flex-col md:items-start md:gap-3"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-kota-red/10 text-kota-red">
                {feature.icon}
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-foreground md:text-base">{feature.title}</h3>
                <p className="mt-0.5 text-xs text-muted-foreground md:text-sm">{feature.description}</p>
              </div>
            </div>
          ))}
        </div>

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
    </div>
  );
};

export default Index;
