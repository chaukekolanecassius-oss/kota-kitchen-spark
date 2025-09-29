import React from "react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import AnimatedCartButton from "@/components/AnimatedCartButton";
import { useCart } from "@/context/CartContext";
import loadedChipsWithPolony from "@/assets/loaded-chips-with-polony.jpg";
import wrappedKotas from "@/assets/wrapped-kotas.jpg";
import classicKotaCut from "@/assets/classic-kota-cut.jpg";
import breakfastKotaSupreme from "@/assets/breakfast-kota-supreme.jpg";
import saucyChipsTakeaway from "@/assets/saucy-chips-takeaway.jpg";
import loadedKotaTower from "@/assets/loaded-kota-tower.jpg";
import polonyKotaClassic from "@/assets/polony-kota-classic.jpg";
import doubleKotaSpecial from "@/assets/double-kota-special.jpg";
import loadedChipsDeluxe from "@/assets/loaded-chips-deluxe.jpg";
import megaLoadedKota from "@/assets/mega-loaded-kota.jpg";
import loadedChipsSalsa from "@/assets/loaded-chips-salsa.jpg";
import gourmetBurgers from "@/assets/gourmet-burgers.jpg";

const menuItems = [
  {
    id: 1,
    name: "Loaded Chips with Polony",
    description: "Golden crispy chips topped with sliced polony and drizzled with tangy tomato sauce",
    price: 25,
    image: loadedChipsWithPolony,
    category: "Chips"
  },
  {
    id: 2,
    name: "Wrapped Kotas",
    description: "Fresh kotas wrapped and ready to go, packed with colorful fillings and sauce",
    price: 30,
    image: wrappedKotas,
    category: "Kotas"
  },
  {
    id: 3,
    name: "Classic Kota Cut",
    description: "Traditional kota cut in half showing all the delicious fillings and fresh bread",
    price: 28,
    image: classicKotaCut,
    category: "Kotas"
  },
  {
    id: 4,
    name: "Breakfast Kota Supreme",
    description: "Ultimate breakfast kota with fried egg, cheese, bacon, polony and all the fixings",
    price: 45,
    image: breakfastKotaSupreme,
    category: "Premium"
  },
  {
    id: 5,
    name: "Saucy Chips Takeaway",
    description: "Perfect takeaway portion of chips drizzled with our signature tomato sauce",
    price: 18,
    image: saucyChipsTakeaway,
    category: "Chips"
  },
  {
    id: 6,
    name: "Loaded Kota Tower",
    description: "Towering kota with mountains of fillings, sauce and fresh ingredients",
    price: 35,
    image: loadedKotaTower,
    category: "Premium"
  },
  {
    id: 7,
    name: "Polony Kota Classic",
    description: "Classic kota featuring sliced polony, fresh vegetables and tangy sauce",
    price: 32,
    image: polonyKotaClassic,
    category: "Kotas"
  },
  {
    id: 8,
    name: "Double Kota Special",
    description: "Two massive kota halves loaded with fillings and artistic sauce drizzles",
    price: 50,
    image: doubleKotaSpecial,
    category: "Premium"
  },
  {
    id: 9,
    name: "Loaded Chips Deluxe",
    description: "Premium chips loaded with sauce, mayo and perfectly seasoned to perfection",
    price: 22,
    image: loadedChipsDeluxe,
    category: "Chips"
  },
  {
    id: 10,
    name: "Mega Loaded Kota",
    description: "The ultimate kota experience with corn, sausages, egg, lettuce and endless fillings",
    price: 55,
    image: megaLoadedKota,
    category: "Premium"
  },
  {
    id: 11,
    name: "Loaded Chips with Salsa",
    description: "Crispy golden chips topped with fresh tomato salsa and colorful vegetables",
    price: 28,
    image: loadedChipsSalsa,
    category: "Chips"
  },
  {
    id: 12,
    name: "Gourmet Burgers",
    description: "Two juicy beef patties with cheese, lettuce, tomato and special sauce on fresh buns",
    price: 65,
    image: gourmetBurgers,
    category: "Burgers"
  }
];

const Menu = () => {
  const { addItem } = useCart();

  const handleAddToCart = (item: typeof menuItems[0]) => {
    addItem(item);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-gradient-to-r from-kota-red to-kota-yellow py-12 md:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-primary-foreground mb-4">
            Our Delicious Menu
          </h1>
          <p className="text-lg md:text-xl text-primary-foreground/90 max-w-2xl mx-auto">
            Fresh ingredients, authentic flavors, and the best kotas!
          </p>
        </div>
      </div>

      {/* Menu Grid */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
          {menuItems.map((item) => (
            <Card 
              key={item.id} 
              className="overflow-hidden hover:shadow-xl transition-all duration-300 group bg-card/95 backdrop-blur-sm border-2 border-border/50"
            >
              <CardHeader className="p-0">
                {item.image ? (
                  <div className="aspect-square overflow-hidden bg-muted/30">
                    <img 
                      src={item.image} 
                      alt={item.name} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 filter brightness-110 contrast-110 saturate-110" 
                      loading="lazy"
                    />
                  </div>
                ) : (
                  <div className="aspect-square overflow-hidden bg-muted/30 flex items-center justify-center">
                    <div className="text-center p-8">
                      <div className="text-4xl mb-2">🥤</div>
                      <div className="text-lg font-semibold text-muted-foreground">Coming Soon</div>
                    </div>
                  </div>
                )}
              </CardHeader>
              <CardContent className="p-4 md:p-6 bg-background/95">
                <div className="flex items-start justify-between mb-3 gap-2">
                  <CardTitle className="text-base md:text-lg leading-tight flex-1 font-semibold text-foreground">
                    {item.name}
                  </CardTitle>
                  <Badge variant="secondary" className="text-xs shrink-0 font-medium">
                    {item.category}
                  </Badge>
                </div>
                <p className="text-muted-foreground text-sm md:text-base mb-4 line-clamp-3 leading-relaxed">
                  {item.description}
                </p>
                <div className="text-xl md:text-2xl font-bold text-kota-red">
                  R{item.price}
                </div>
              </CardContent>
              <CardFooter className="p-4 md:p-6 pt-0 flex justify-center bg-background/95">
                <AnimatedCartButton onClick={() => handleAddToCart(item)} />
              </CardFooter>
            </Card>
          ))}
        </div>

        {/* Call to Action */}
        <div className="text-center mt-12 md:mt-16">
          
        </div>
      </div>
    </div>
  );
};

export default Menu;