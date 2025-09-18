import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import AnimatedCartButton from "@/components/AnimatedCartButton";
import { useCart } from "@/context/CartContext";
import spatloSpecial from "@/assets/spatlo-special.jpg";
import loadedBeast from "@/assets/loaded-beast.jpg";
import monsterKota from "@/assets/monster-kota.jpg";
import ultimateStack from "@/assets/ultimate-stack.jpg";
import bunnyTower from "@/assets/bunny-tower.jpg";
import tripleDecker from "@/assets/triple-decker.jpg";
import loadedRussianChips from "@/assets/loaded-russian-chips.jpg";
import meatLoverChips from "@/assets/meat-lover-chips.jpg";
import baconLoadedChips from "@/assets/bacon-loaded-chips.jpg";
import supremeLoadedChips from "@/assets/supreme-loaded-chips.jpg";
import signatureKotaSpecial from "@/assets/signature-kota-special.jpg";
import saucyLoadedChips from "@/assets/saucy-loaded-chips.jpg";
import cappyOrangeJuice from "@/assets/cappy-orange-juice.jpg";
import fantaOrange from "@/assets/fanta-orange.jpg";
import pepsiCola from "@/assets/pepsi-cola.jpg";
import spriteLemonLime from "@/assets/sprite-lemon-lime.webp";
import cocaCola from "@/assets/coca-cola.jpg";

const menuItems = [{
  id: 1,
  name: "The Spatlo Special",
  description: "Our signature tower of indulgence - loaded with Russian sausage, crispy chips, melted cheese, fresh lettuce, and premium sauces",
  price: 40,
  image: spatloSpecial,
  category: "Signature"
}, {
  id: 2,
  name: "The Loaded Beast",
  description: "A monster creation with layers of beef patty, crispy bacon, melted cheese, golden chips, and special sauce",
  price: 35,
  image: loadedBeast,
  category: "Premium"
}, {
  id: 3,
  name: "Monster Kota Burger",
  description: "Towering beef burger with Russian sausage, chips, cheese, and all the fixings - a true beast of a meal",
  price: 30,
  image: monsterKota,
  category: "Premium"
}, {
  id: 4,
  name: "Ultimate Stack",
  description: "Multi-layered masterpiece with beef, chicken, bacon, cheese, fresh veggies, and signature sauces",
  price: 50,
  image: ultimateStack,
  category: "Premium"
}, {
  id: 5,
  name: "Bunny Chow Tower",
  description: "Elevated bunny chow experience with curry-filled bread, topped with crispy elements and fresh garnish",
  price: 65,
  image: bunnyTower,
  category: "Specialty"
}, {
  id: 6,
  name: "Triple Decker Supreme",
  description: "Three layers of pure indulgence with multiple meats, cheese, crispy chips, and gourmet toppings",
  price: 25,
  image: tripleDecker,
  category: "Premium"
}, {
  id: 7,
  name: "Loaded Russian Chips",
  description: "Golden crispy chips loaded with sliced Russian sausage, tangy sauce, and fresh herbs",
  price: 45,
  image: loadedRussianChips,
  category: "Chips"
}, {
  id: 8,
  name: "Meat Lover's Chips",
  description: "Crispy chips topped with mixed grilled meats, peppers, onions, and savory sauce",
  price: 52,
  image: meatLoverChips,
  category: "Chips"
}, {
  id: 9,
  name: "Bacon Loaded Chips",
  description: "Fresh cut chips generously topped with crispy bacon pieces and special sauce",
  price: 35,
  image: baconLoadedChips,
  category: "Chips"
}, {
  id: 10,
  name: "Supreme Loaded Chips",
  description: "The ultimate chips experience with multiple meat toppings, cheese, and gourmet sauces",
  price: 49,
  image: supremeLoadedChips,
  category: "Chips"
}, {
  id: 11,
  name: "Signature Kota Special",
  description: "Classic kota filled with premium ingredients, served with crispy chips and signature sauce",
  price: 25,
  image: signatureKotaSpecial,
  category: "Main"
}, {
  id: 12,
  name: "Saucy Loaded Chips",
  description: "Perfectly seasoned chips drizzled with tangy tomato sauce and creamy mayo",
  price: 42,
  image: saucyLoadedChips,
  category: "Chips"
}, {
  id: 13,
  name: "Cappy Orange Juice",
  description: "100% fruit juice blend with orange, apple, grape and pear - refreshing and natural",
  price: 18,
  image: cappyOrangeJuice,
  category: "Beverages"
}, {
  id: 14,
  name: "Fanta Orange",
  description: "Classic sparkling orange flavoured drink - bubbly and refreshing",
  price: 15,
  image: fantaOrange,
  category: "Beverages"
}, {
  id: 15,
  name: "Pepsi Cola",
  description: "Original cola taste with that distinctive Pepsi flavour - bold and refreshing",
  price: 15,
  image: pepsiCola,
  category: "Beverages"
}, {
  id: 16,
  name: "Sprite Lemon Lime",
  description: "Low kilojoule lemon lime flavoured sparkling drink - crisp and refreshing",
  price: 15,
  image: spriteLemonLime,
  category: "Beverages"
}, {
  id: 17,
  name: "Coca-Cola",
  description: "The original taste of Coca-Cola - classic, refreshing and timeless",
  price: 15,
  image: cocaCola,
  category: "Beverages"
}];
const Menu = () => {
  const {
    addItem
  } = useCart();
  const handleAddToCart = (item: typeof menuItems[0]) => {
    addItem(item);
  };
  return <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-gradient-to-r from-kota-red to-kota-yellow py-12 md:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-primary-foreground mb-4">
            Our Delicious Menu
          </h1>
          <p className="text-lg md:text-xl text-primary-foreground/90 max-w-2xl mx-auto">
            Fresh ingredients, authentic flavors, and the best kotas in town!
          </p>
        </div>
      </div>

      {/* Menu Grid */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
          {menuItems.map(item => <Card key={item.id} className="overflow-hidden hover:shadow-xl transition-all duration-300 group bg-card/95 backdrop-blur-sm border-2 border-border/50">
              <CardHeader className="p-0">
                <div className="aspect-square overflow-hidden bg-muted/30">
                  <img 
                    src={item.image} 
                    alt={item.name} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 filter brightness-110 contrast-110 saturate-110" 
                    loading="lazy"
                  />
                </div>
              </CardHeader>
              <CardContent className="p-4 md:p-6 bg-background/95">
                <div className="flex items-start justify-between mb-3 gap-2">
                  <CardTitle className="text-base md:text-lg leading-tight flex-1 font-semibold text-foreground">{item.name}</CardTitle>
                  <Badge variant="secondary" className="text-xs shrink-0 font-medium">{item.category}</Badge>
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
            </Card>)}
        </div>

        {/* Call to Action */}
        <div className="text-center mt-12 md:mt-16">
          
          
          
        </div>
      </div>
    </div>;
};
export default Menu;