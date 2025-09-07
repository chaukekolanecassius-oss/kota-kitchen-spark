import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Heart, Clock, MapPin, Star } from "lucide-react";
import AnimatedGlowButton from "@/components/AnimatedGlowButton";
import heroImage from "/lovable-uploads/3a17847e-013f-4215-97ba-813f0cca7c52.png";

const Index = () => {
  const features = [
    {
      icon: <Heart className="h-6 w-6" />,
      title: "Made with Love",
      description: "Every kota is prepared with care using fresh, quality ingredients"
    },
    {
      icon: <Clock className="h-6 w-6" />,
      title: "Fresh & Fast",
      description: "Quick service without compromising on taste and quality"
    },
    {
      icon: <MapPin className="h-6 w-6" />,
      title: "Local Favorite",
      description: "Proudly serving our township community with authentic flavors"
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="relative min-h-screen bg-gradient-to-br from-kota-cream via-background to-kota-cream">
        <div className="relative h-full w-full min-h-screen">
          {/* Background Image */}
          <div className="absolute inset-0">
            <img
              src={heroImage}
              alt="Delicious Kota Sandwich"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/40"></div>
          </div>
          
          {/* Centered Content */}
          <div className="relative z-10 flex items-center justify-center min-h-screen px-4 py-20">
            <div className="text-center max-w-4xl mx-auto">
              <h1 className="text-3xl md:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">
                The Best Kotas in Town
              </h1>
              <p className="text-lg md:text-xl text-white/90 mb-8 max-w-2xl mx-auto">
                Fresh ingredients, authentic flavors, and made with love in our township kitchen
              </p>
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
      <section className="py-12 md:py-20 bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12 md:mb-16">
            <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-4">
              Why Choose Kota Kings?
            </h2>
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
              We're not just serving food - we're serving community, tradition, and love
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="text-center hover:shadow-lg transition-all duration-300 border-0 bg-card/50 backdrop-blur-sm">
                <CardContent className="p-6 md:p-8">
                  <div className="w-14 h-14 md:w-16 md:h-16 bg-gradient-to-r from-kota-red to-kota-yellow rounded-full flex items-center justify-center text-primary-foreground mx-auto mb-4">
                    {feature.icon}
                  </div>
                  <h3 className="text-lg md:text-xl font-semibold mb-2">{feature.title}</h3>
                  <p className="text-sm md:text-base text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-12 md:py-20 bg-gradient-to-r from-kota-red to-kota-yellow">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-primary-foreground mb-4">
            Ready for the Best Kota in Town?
          </h2>
          <p className="text-lg md:text-xl text-primary-foreground/90 mb-6 md:mb-8 max-w-2xl mx-auto">
            Don't wait - your taste buds are calling! Order now and taste why we're the talk of the township.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 md:gap-4 justify-center items-center max-w-md sm:max-w-none mx-auto">
            <Link to="/order" className="w-full sm:w-auto">
              <Button 
                size="lg" 
                variant="secondary"
                className="bg-card text-kota-red hover:bg-card/90 font-semibold px-6 md:px-8 py-4 md:py-6 text-base md:text-lg w-full sm:w-auto min-h-[48px]"
              >
                Start Your Order
              </Button>
            </Link>
            <Link to="/contact" className="w-full sm:w-auto">
              <Button 
                size="lg" 
                variant="outline"
                className="border-2 border-primary-foreground text-primary-foreground hover:bg-primary-foreground hover:text-kota-red px-6 md:px-8 py-4 md:py-6 text-base md:text-lg w-full sm:w-auto min-h-[48px]"
              >
                Contact Us
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Testimonials/Social Proof */}
      <section className="py-12 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12 md:mb-16">
            <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-4">
              What Our Customers Say
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {[
              {
                name: "Thabo M.",
                text: "Best kota in Soweto! The bread is always fresh and the filling is generous. Been coming here for years!",
                rating: 5
              },
              {
                name: "Nomsa K.",
                text: "Quick service and delicious food. Their vetkoek is amazing too. Perfect for lunch breaks!",
                rating: 5
              },
              {
                name: "Sipho D.",
                text: "Family-owned business with heart. You can taste the love in every bite. Highly recommended!",
                rating: 5
              }
            ].map((testimonial, index) => (
              <Card key={index} className="hover:shadow-lg transition-shadow">
                <CardContent className="p-4 md:p-6">
                  <div className="flex items-center mb-2">
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-kota-yellow text-kota-yellow" />
                    ))}
                  </div>
                  <p className="text-sm md:text-base text-muted-foreground mb-4 italic">"{testimonial.text}"</p>
                  <p className="text-sm md:text-base font-semibold text-kota-brown">- {testimonial.name}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Index;
