import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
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
import MobileHome from "@/components/MobileHome";
import SEO from "@/components/SEO";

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
  return <div className="min-h-screen bg-background">
      <SEO
        title="Kota Kings — Order Authentic Township Kotas Online"
        description="Kota Kings is South Africa's mobile-first kota ordering and delivery platform. Browse local vendors, order kotas, loaded chips, drinks and combos with fast township delivery."
        path="/"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Kota Kings",
          url: "https://kota-kings.lovable.app/",
          potentialAction: {
            "@type": "SearchAction",
            target: "https://kota-kings.lovable.app/#/search?q={search_term_string}",
            "query-input": "required name=search_term_string",
          },
        }}
      />
      <h1 className="sr-only">Kota Kings — order authentic South African kotas online for fast township delivery</h1>
      {/* Mobile redesigned home */}
      <div className="md:hidden">
        <MobileHome />
      </div>

      {/* Desktop / tablet — original layout preserved */}
      <div className="hidden md:block">
      {/* Hero Section */}
      <section className="relative min-h-screen bg-gradient-to-br from-kota-cream via-background to-kota-cream hero-container">
        <div className="relative h-full w-full min-h-screen">
          {/* Background Image */}
          <div className="absolute inset-0">
            <img src={vendorHeroUrl || heroImage} alt="Delicious Kota Sandwich" className="w-full h-full object-cover hero-image" fetchPriority="high" loading="eager" width="1920" height="1080" decoding="sync" sizes="100vw" />
            <div className="absolute inset-0 bg-black/40"></div>
          </div>
          
          {/* Centered Content */}
          <div className="relative z-10 flex items-center justify-center min-h-screen px-4 py-20">
            <div className="text-center max-w-4xl mx-auto">
              <h2 className="text-3xl md:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">
                <TypewriterText />
              </h2>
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

      {/* Features Section */}
      <section className="py-12 md:py-20 bg-[image:var(--gradient-warm)]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            {features.map((feature, index) => <Card key={index} className="text-center hover:shadow-lg transition-all duration-300 border-0 bg-primary/90 shadow-[var(--shadow-food)]">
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
      <section className="py-12 md:py-20 bg-gradient-to-r from-kota-red to-kota-yellow">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-primary-foreground mb-4">
            Ready for the Best Kota?
          </h2>
          <p className="text-lg md:text-xl text-primary-foreground/90 mb-6 md:mb-8 max-w-2xl mx-auto">
            Don't wait - your taste buds are calling! Order now and taste why we're the best.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 md:gap-4 justify-center items-center max-w-md sm:max-w-none mx-auto">
            <AnimatedOrderStartButton />
            <Link to="/contact" className="w-full sm:w-auto">
              
            </Link>
          </div>
        </div>
      </section>

      {/* Testimonials/Social Proof */}
      
      </div>
    </div>;
};
export default Index;