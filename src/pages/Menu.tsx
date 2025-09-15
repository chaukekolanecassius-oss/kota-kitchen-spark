import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import AnimatedCartButton from "@/components/AnimatedCartButton";
import { useCart } from "@/context/CartContext";
import loadedKotaBoard from "@/assets/loaded-kota-board.jpg";
import gourmetLoadedKota from "@/assets/gourmet-loaded-kota.jpg";
import classicKotaChips from "@/assets/classic-kota-chips.jpg";
const menuItems = [{
  id: 1,
  name: "Loaded Kota Board Special",
  description: "Premium loaded kota with Russian sausage, chips, cheese, and signature sauces on a wooden board",
  price: 65,
  image: loadedKotaBoard,
  category: "Premium"
}, {
  id: 2,
  name: "Gourmet Loaded Kota",
  description: "Artisan kota loaded with premium fillings, melted cheese, fresh vegetables, and gourmet sauces",
  price: 55,
  image: gourmetLoadedKota,
  category: "Premium"
}, {
  id: 3,
  name: "Classic Kota & Chips",
  description: "Traditional kota cut into quarters with a side of golden chips - perfect for sharing",
  price: 45,
  image: classicKotaChips,
  category: "Main"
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
          {menuItems.map(item => <Card key={item.id} className="overflow-hidden hover:shadow-xl transition-all duration-300 group">
              <CardHeader className="p-0">
                <div className="aspect-square overflow-hidden">
                  <img src={item.image} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                </div>
              </CardHeader>
              <CardContent className="p-4 md:p-6">
                <div className="flex items-start justify-between mb-2 gap-2">
                  <CardTitle className="text-base md:text-lg leading-tight flex-1">{item.name}</CardTitle>
                  <Badge variant="secondary" className="text-xs shrink-0">{item.category}</Badge>
                </div>
                <p className="text-muted-foreground text-xs md:text-sm mb-3 md:mb-4 line-clamp-2">
                  {item.description}
                </p>
                <div className="text-xl md:text-2xl font-bold text-kota-red">
                  R{item.price}
                </div>
              </CardContent>
              <CardFooter className="p-4 md:p-6 pt-0 flex justify-center">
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