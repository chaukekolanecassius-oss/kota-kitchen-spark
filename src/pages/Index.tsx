import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Heart, Clock, MapPin, Star } from "lucide-react";
import heroImage from "@/assets/hero-kota.jpg";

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
      <section className="relative overflow-hidden bg-gradient-to-br from-kota-cream via-background to-kota-cream">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center py-20">
            <div className="text-center lg:text-left">
              <Badge 
                variant="secondary" 
                className="mb-4 bg-gradient-to-r from-kota-red to-kota-yellow text-primary-foreground"
              >
                ⭐ Township's Best Kotas
              </Badge>
              <h1 className="text-4xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-kota-red via-kota-brown to-kota-yellow bg-clip-text text-transparent">
                Fresh, Tasty, and Made with Love
              </h1>
              <p className="text-xl text-muted-foreground mb-8 max-w-2xl">
                Order the kota that fills your stomach and your soul! We serve authentic, 
                delicious street food made with the freshest ingredients and lots of heart.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                <Link to="/order">
                  <Button 
                    size="lg" 
                    className="bg-gradient-to-r from-kota-red to-kota-yellow hover:from-kota-red/90 hover:to-kota-yellow/90 text-primary-foreground font-semibold px-8 py-6 text-lg shadow-lg"
                  >
                    Order Now
                  </Button>
                </Link>
                <Link to="/menu">
                  <Button 
                    variant="outline" 
                    size="lg"
                    className="border-2 border-kota-red text-kota-red hover:bg-kota-red hover:text-primary-foreground px-8 py-6 text-lg"
                  >
                    View Menu
                  </Button>
                </Link>
              </div>
            </div>
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-kota-red to-kota-yellow rounded-3xl blur-2xl opacity-20"></div>
              <img
                src={heroImage}
                alt="Delicious Kota Sandwich"
                className="relative w-full h-auto rounded-3xl shadow-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Why Choose Kota Kings?
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              We're not just serving food - we're serving community, tradition, and love
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="text-center hover:shadow-lg transition-all duration-300 border-0 bg-card/50 backdrop-blur-sm">
                <CardContent className="p-8">
                  <div className="w-16 h-16 bg-gradient-to-r from-kota-red to-kota-yellow rounded-full flex items-center justify-center text-primary-foreground mx-auto mb-4">
                    {feature.icon}
                  </div>
                  <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-kota-red to-kota-yellow">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-primary-foreground mb-4">
            Ready for the Best Kota in Town?
          </h2>
          <p className="text-xl text-primary-foreground/90 mb-8 max-w-2xl mx-auto">
            Don't wait - your taste buds are calling! Order now and taste why we're the talk of the township.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/order">
              <Button 
                size="lg" 
                variant="secondary"
                className="bg-card text-kota-red hover:bg-card/90 font-semibold px-8 py-6 text-lg"
              >
                Start Your Order
              </Button>
            </Link>
            <Link to="/contact">
              <Button 
                size="lg" 
                variant="outline"
                className="border-2 border-primary-foreground text-primary-foreground hover:bg-primary-foreground hover:text-kota-red px-8 py-6 text-lg"
              >
                Contact Us
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Testimonials/Social Proof */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              What Our Customers Say
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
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
                <CardContent className="p-6">
                  <div className="flex items-center mb-2">
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-kota-yellow text-kota-yellow" />
                    ))}
                  </div>
                  <p className="text-muted-foreground mb-4 italic">"{testimonial.text}"</p>
                  <p className="font-semibold text-kota-brown">- {testimonial.name}</p>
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
