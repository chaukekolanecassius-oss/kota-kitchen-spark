import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MapPin, Utensils, Flame } from "lucide-react";
import AnimatedGlowButton from "@/components/AnimatedGlowButton";
import AnimatedHeart from "@/components/AnimatedHeart";
import AnimatedClock from "@/components/AnimatedClock";
import AnimatedLocationPin from "@/components/AnimatedLocationPin";
import heroImage from "@/assets/hero-kota-final.jpg";
import TypewriterText from "@/components/TypewriterText";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";

// Import food images for featured menu
import classicKota from "@/assets/classic-kota-chips.jpg";
import loadedChips from "@/assets/loaded-chips-deluxe.jpg";
import monsterKota from "@/assets/monster-kota.jpg";
const Index = () => {
  // Fetch approved vendors for store locations
  const { data: vendors = [] } = useQuery({
    queryKey: ['approved-vendors-home'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vendors')
        .select('id, business_name, place, logo_url, delivery_available')
        .eq('status', 'approved')
        .limit(4);
      if (error) throw error;
      return data || [];
    }
  });

  const featuredItems = [
    { name: "Classic Kota", description: "Traditional township favorite", image: classicKota, price: "R35" },
    { name: "Loaded Chips", description: "Crispy chips with all the toppings", image: loadedChips, price: "R25" },
    { name: "Monster Kota", description: "For the big appetite", image: monsterKota, price: "R55" },
  ];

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
      {/* Hero Section */}
      <section className="relative min-h-screen bg-gradient-to-br from-kota-cream via-background to-kota-cream hero-container">
        <div className="relative h-full w-full min-h-screen">
          {/* Background Image */}
          <div className="absolute inset-0">
            <img src={heroImage} alt="Delicious Kota Sandwich" className="w-full h-full object-cover hero-image" fetchPriority="high" loading="eager" width="1920" height="1080" decoding="sync" sizes="100vw" />
            <div className="absolute inset-0 bg-black/40"></div>
          </div>
          
          {/* Centered Content */}
          <div className="relative z-10 flex items-center justify-center min-h-screen px-4 py-20">
            <div className="text-center max-w-4xl mx-auto">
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
            <Link to="/menu" className="w-full sm:w-auto">
              <Button size="lg" variant="secondary" className="bg-card text-kota-red hover:bg-card/90 font-semibold px-6 md:px-8 py-4 md:py-6 text-base md:text-lg w-full sm:w-auto min-h-[48px]">
                Start Your Order
              </Button>
            </Link>
            <Link to="/contact" className="w-full sm:w-auto">
              
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Menu Section */}
      <section className="py-12 md:py-20 bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Flame className="h-6 w-6 text-kota-red" />
              <span className="text-kota-red font-semibold text-sm uppercase tracking-wider">Popular Items</span>
            </div>
            <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-foreground">
              Our Bestsellers
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            {featuredItems.map((item, index) => (
              <Card key={index} className="overflow-hidden hover:shadow-xl transition-all duration-300 group">
                <div className="aspect-[4/3] overflow-hidden">
                  <img 
                    src={item.image} 
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                </div>
                <CardContent className="p-4 md:p-6">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-lg md:text-xl font-semibold text-foreground">{item.name}</h3>
                    <span className="text-kota-red font-bold text-lg">{item.price}</span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">{item.description}</p>
                  <Link to="/menu">
                    <Button variant="outline" className="w-full">View Menu</Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Store Locations Section */}
      {vendors.length > 0 && (
        <section className="py-12 md:py-20 bg-muted/30">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-10">
              <div className="flex items-center justify-center gap-2 mb-2">
                <MapPin className="h-6 w-6 text-kota-red" />
                <span className="text-kota-red font-semibold text-sm uppercase tracking-wider">Find Us</span>
              </div>
              <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-foreground">
                Our Locations
              </h2>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
              {vendors.map((vendor) => (
                <Card key={vendor.id} className="hover:shadow-lg transition-all duration-300">
                  <CardContent className="p-4 md:p-6 text-center">
                    {vendor.logo_url ? (
                      <img 
                        src={vendor.logo_url} 
                        alt={vendor.business_name}
                        className="w-16 h-16 rounded-full mx-auto mb-3 object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-full mx-auto mb-3 bg-kota-red/10 flex items-center justify-center">
                        <Utensils className="h-8 w-8 text-kota-red" />
                      </div>
                    )}
                    <h3 className="font-semibold text-foreground mb-1">{vendor.business_name}</h3>
                    <p className="text-sm text-muted-foreground mb-2">{vendor.place}</p>
                    {vendor.delivery_available && (
                      <span className="inline-block text-xs bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 px-2 py-1 rounded-full">
                        Delivery Available
                      </span>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>;
};
export default Index;