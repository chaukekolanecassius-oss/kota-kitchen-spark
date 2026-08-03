import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { Search, ChevronRight, Star } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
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
  const {
    user,
    loading,
    signOut
  } = useAuth();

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

  const features = [{
    icon: <AnimatedHeart className="h-6 w-6" />,
    title: "Made with Love",
    description: "Every kota is prepared with care using fresh, quality ingredients"
  }, {
    icon: <AnimatedClock className="h-6 w-6" />,
    title: "Fresh & Fast",
    description: "Quick service without compromising on taste and quality"
  }, {
    icon: <AnimatedLocationPin className="h-6 w-6" />,
    title: "Local Favorite",
    description: "Proudly serving our township community with authentic flavors"
  }];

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

  return <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="relative min-h-[70vh] md:min-h-screen bg-gradient-to-br from-kota-cream via-background to-kota-cream hero-container">
        <div className="relative h-full w-full min-h-[70vh] md:min-h-screen">
          {/* Background Image */}
          <div className="absolute inset-0 overflow-hidden rounded-b-[2rem] md:rounded-none">
            <img src={vendorHeroUrl || heroImage} alt="Delicious Kota Sandwich" className="w-full h-full object-cover hero-image" fetchPriority="high" loading="eager" width="1920" height="1080" decoding="sync" sizes="100vw" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/40"></div>
          </div>

          {/* Centered Content */}
          <div className="relative z-10 flex items-center justify-center min-h-[70vh] md:min-h-screen px-4 py-16 md:py-20">
            <div className="text-center max-w-4xl mx-auto w-full">
              <h1 className="text-3xl md:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">
                <TypewriterText />
              </h1>
              <div className="flex flex-col sm:flex-row gap-4 md:gap-6 justify-center items-center">
                <Link to="/order">
                  <AnimatedGlowButton variant="primary">
                    Order Now
                  </AnimatedGlowButton>
                </Link>
                <Link to="/menu">
                  <AnimatedGlowButton variant="secondary">
                    View Menu
                  </AnimatedGlowButton>
                </Link>
                {!loading && user && <AnimatedGlowButton variant="primary" onClick={signOut}>
                    Sign Out
                  </AnimatedGlowButton>}
                {!loading && !user && <Link to="/auth">
                    <AnimatedGlowButton variant="secondary">
                      Sign In
                    </AnimatedGlowButton>
                  </Link>}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* App-style browse area */}
      <section className="px-4 pt-6 pb-2 md:px-8 md:pt-10 mx-auto max-w-7xl">
        {/* Search */}
        <Link
          to="/menu"
          className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3.5 shadow-[var(--shadow-card)] transition-all hover:shadow-[var(--shadow-food)] active:scale-[0.99]"
        >
          <Search className="h-5 w-5 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">Search for meals or items</span>
        </Link>

        {/* Promo banner */}
        <Link
          to="/menu"
          className="mt-4 flex items-center justify-between gap-4 overflow-hidden rounded-2xl bg-[image:var(--gradient-warm)] p-5 shadow-[var(--shadow-food)] transition-transform active:scale-[0.99]"
        >
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-primary-foreground/80">
              Limited time offer
            </p>
            <p className="mt-1 text-2xl font-extrabold leading-tight text-primary-foreground">
              Fresh Kotas,<br />straight to you
            </p>
            <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-background px-3 py-1.5 text-xs font-bold text-foreground">
              Order now <ChevronRight className="h-3.5 w-3.5" />
            </span>
          </div>
          <img
            src={menuKota}
            alt="Loaded kota"
            loading="lazy"
            className="h-24 w-24 shrink-0 rounded-2xl object-cover shadow-lg md:h-32 md:w-32"
          />
        </Link>

        {/* Categories */}
        <div className="mt-7 flex items-center justify-between">
          <h2 className="text-lg font-bold text-foreground md:text-xl">Categories</h2>
          <Link to="/menu" className="text-sm font-semibold text-kota-red">See all</Link>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-3 md:gap-6">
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
          <Link to="/menu" className="text-sm font-semibold text-kota-red">See all</Link>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-3 md:gap-6">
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
                <p className="truncate text-xs font-semibold text-foreground md:text-sm">{item.name}</p>
                <span className="mt-1 flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                  <Star className="h-3 w-3 fill-kota-yellow text-kota-yellow" />
                  {item.rating}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Features Section */}
      <section className="py-8 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-8">
            {features.map((feature, index) => <Card key={index} className="text-center hover:shadow-lg transition-all duration-300 border-0 bg-primary/90 shadow-[var(--shadow-food)] rounded-2xl">
                <CardContent className="p-6 md:p-8">
                  <div className="w-14 h-14 md:w-16 md:h-16 bg-primary-foreground rounded-full flex items-center justify-center mx-auto mb-4 shadow-[var(--shadow-card)]">
                    {feature.icon}
                  </div>
                  <h3 className="text-lg md:text-xl font-semibold text-primary-foreground mb-2">{feature.title}</h3>
                  <p className="text-sm md:text-base text-primary-foreground/80">{feature.description}</p>
                </CardContent>
              </Card>)}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="mx-4 mb-8 rounded-3xl bg-gradient-to-r from-kota-red to-kota-yellow py-10 md:mx-auto md:mb-0 md:max-w-none md:rounded-none md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-primary-foreground mb-4">
            Ready for the Best Kota?
          </h2>
          <p className="text-base md:text-xl text-primary-foreground/90 mb-6 md:mb-8 max-w-2xl mx-auto">
            Don't wait - your taste buds are calling! Order now and taste why we're the best.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 md:gap-4 justify-center items-center max-w-md sm:max-w-none mx-auto">
            <AnimatedOrderStartButton />
          </div>
        </div>
      </section>
    </div>;
};
export default Index;
