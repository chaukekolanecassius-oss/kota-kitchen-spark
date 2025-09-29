import React from "react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import AnimatedCartButton from "@/components/AnimatedCartButton";
import { useCart } from "@/context/CartContext";
import loadedKotaSpecial from "@/assets/loaded-kota-special.jpg";
import saucyLoadedChipsSpecial from "@/assets/saucy-loaded-chips-special.jpg";
import megaKotaRussian from "@/assets/mega-kota-russian.jpg";
import clubSandwichCombo from "@/assets/club-sandwich-combo.jpg";
import towerKotaDeluxe from "@/assets/tower-kota-deluxe.jpg";
import russianFeastChips from "@/assets/russian-feast-chips.jpg";
import loadedChipsCombo from "@/assets/loaded-chips-combo.jpg";
import ultimateKotaRussian from "@/assets/ultimate-kota-russian.jpg";

const menuItems = [
  {
    id: 1,
    name: "Loaded Kota Special",
    description: "Our signature loaded kota with premium fillings, fresh bread, and special sauce",
    price: 35,
    image: loadedKotaSpecial,
    category: "Premium"
  },
  {
    id: 2,
    name: "Saucy Loaded Chips",
    description: "Golden crispy chips generously drizzled with tangy tomato sauce and creamy mayo",
    price: 20,
    image: saucyLoadedChipsSpecial,
    category: "Chips"
  },
  {
    id: 3,
    name: "Mega Kota Russian",
    description: "Massive kota packed with Russian sausage, fresh fillings, and all the trimmings",
    price: 40,
    image: megaKotaRussian,
    category: "Main"
  },
  {
    id: 4,
    name: "Club Sandwich Combo",
    description: "Triple-layer club sandwich with polony, cheese, served with golden chips and Russian sausage",
    price: 38,
    image: clubSandwichCombo,
    category: "Combos"
  },
  {
    id: 5,
    name: "Tower Kota Deluxe",
    description: "Ultimate tower kota with chips, Russian sausage, sauce drizzles, and fresh bread topping",
    price: 27,
    image: towerKotaDeluxe,
    category: "Premium"
  },
  {
    id: 6,
    name: "Russian Feast Chips",
    description: "Loaded chips topped with multiple Russian sausages and signature sauce medley",
    price: 40,
    image: russianFeastChips,
    category: "Chips"
  },
  {
    id: 7,
    name: "Loaded Chips Combo",
    description: "Crispy chips loaded with sauce, perfectly seasoned and served fresh",
    price: 30,
    image: loadedChipsCombo,
    category: "Chips"
  },
  {
    id: 8,
    name: "Ultimate Kota Russian",
    description: "The ultimate kota experience with Russian sausage, golden chips, and signature sauce drizzles",
    price: 23,
    image: ultimateKotaRussian,
    category: "Premium"
  },
  {
    id: 9,
    name: "Coca-Cola",
    description: "Coming Soon",
    price: 15,
    image: "",
    category: "Beverages"
  },
  {
    id: 10,
    name: "Pepsi Cola",
    description: "Coming Soon",
    price: 15,
    image: "",
    category: "Beverages"
  },
  {
    id: 11,
    name: "Fanta Orange",
    description: "Coming Soon",
    price: 15,
    image: "",
    category: "Beverages"
  },
  {
    id: 12,
    name: "Sprite",
    description: "Coming Soon",
    price: 15,
    image: "",
    category: "Beverages"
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