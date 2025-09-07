import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import AnimatedCartButton from "@/components/AnimatedCartButton";
import { useCart } from "@/context/CartContext";
import kota1 from "/lovable-uploads/0f77c19b-35a6-4f03-ba01-5e87c60cbe75.png";
import kota2 from "/lovable-uploads/728d15b5-056a-413e-81f6-e66b9780aa76.png";
import kota3 from "/lovable-uploads/044f69d2-b4bb-4676-8dd1-09b2e44f3939.png";
import kota4 from "/lovable-uploads/3c0ff9b5-9d4f-433d-8fc1-a32863a3aebc.png";
import kota5 from "/lovable-uploads/75477f21-0908-4b9b-822f-09a7f4e243ca.png";
import loadedChips1 from "/lovable-uploads/ae018fa4-7f1e-465c-9a1c-974cefd33c94.png";
import loadedChips2 from "/lovable-uploads/fc82b585-6616-4060-b4d9-fc3314adf172.png";
import loadedChips3 from "/lovable-uploads/d57998d3-ebf8-4235-b5c9-0020fd145051.png";
import loadedChips4 from "/lovable-uploads/a8710750-47da-4617-822d-ca2e797a139e.png";
import loadedChips5 from "/lovable-uploads/7b560bc3-854e-4f18-aff3-96d67b88c9f9.png";
import coldDrinks from "/lovable-uploads/648d828e-e447-42f9-85ff-7d2808d4e705.png";
import vetkoek1 from "/lovable-uploads/728a6097-f08f-4f6f-b252-19788a5adc6f.png";
import vetkoek2 from "/lovable-uploads/1eab2415-77f8-407f-9679-8c38fedb7e1a.png";
import vetkoek3 from "/lovable-uploads/a9509adc-1a4a-4373-bf14-589034765a9f.png";

const menuItems = [
  {
    id: 1,
    name: "Gourmet Kota Tower",
    description: "Premium kota with bacon, cheese, lettuce, and special sauce - served with a refreshing drink",
    price: 45,
    image: kota1,
    category: "Premium",
  },
  {
    id: 9,
    name: "Ultimate Bacon Kota",
    description: "Massive kota loaded with crispy bacon, cheese, eggs, and all the fixings",
    price: 55,
    image: kota2,
    category: "Premium",
  },
  {
    id: 10,
    name: "Deluxe Kota Special",
    description: "Artisan kota with premium fillings, cheese, and gourmet sauces",
    price: 40,
    image: kota3,
    category: "Main",
  },
  {
    id: 11,
    name: "Triple Stack Kota",
    description: "Triple-layer kota with multiple patties, cheese, and all the classics",
    price: 60,
    image: kota4,
    category: "Premium",
  },
  {
    id: 12,
    name: "Classic Loaded Kota",
    description: "Traditional kota with bacon, chips, cheese, lettuce, and signature sauces",
    price: 35,
    image: kota5,
    category: "Main",
  },
  {
    id: 2,
    name: "Small Loaded Slap Chips",
    description: "Golden crispy chips loaded with cheese, mayo, and tomato sauce",
    price: 18,
    image: loadedChips1,
    category: "Sides",
  },
  {
    id: 5,
    name: "Medium Loaded Slap Chips",
    description: "Perfect portion of loaded chips with cheese and sauces",
    price: 22,
    image: loadedChips2,
    category: "Sides",
  },
  {
    id: 6,
    name: "Large Loaded Slap Chips",
    description: "Generous portion of crispy chips with cheese, mayo, and tomato sauce",
    price: 28,
    image: loadedChips3,
    category: "Sides",
  },
  {
    id: 7,
    name: "Extra Large Loaded Chips",
    description: "Massive serving of loaded chips perfect for sharing",
    price: 35,
    image: loadedChips4,
    category: "Sides",
  },
  {
    id: 8,
    name: "Ultimate Loaded Chips",
    description: "The ultimate loaded chips experience with all the toppings",
    price: 40,
    image: loadedChips5,
    category: "Sides",
  },
  {
    id: 3,
    name: "Ice Cold Coca-Cola",
    description: "Refreshing Coca-Cola to complement your meal - 440ml",
    price: 12,
    image: coldDrinks,
    category: "Drinks",
  },
  {
    id: 15,
    name: "Orange Fanta",
    description: "Zesty orange Fanta for a citrus kick - 440ml",
    price: 12,
    image: coldDrinks,
    category: "Drinks",
  },
  {
    id: 16,
    name: "Sprite",
    description: "Crisp and refreshing lemon-lime Sprite - 440ml",
    price: 12,
    image: coldDrinks,
    category: "Drinks",
  },
  {
    id: 17,
    name: "Creme Soda",
    description: "Sweet and creamy green Creme Soda - 440ml",
    price: 12,
    image: coldDrinks,
    category: "Drinks",
  },
  {
    id: 4,
    name: "Fresh Golden Vetkoek",
    description: "Traditional fried bread, soft and fluffy - perfect on its own or filled",
    price: 15,
    image: vetkoek1,
    category: "Traditional",
  },
  {
    id: 13,
    name: "Crispy Vetkoek Basket",
    description: "Perfectly crispy vetkoek served in a basket - ideal for sharing",
    price: 25,
    image: vetkoek2,
    category: "Traditional",
  },
  {
    id: 14,
    name: "Premium Vetkoek Platter",
    description: "Selection of freshly made vetkoek on a serving platter",
    price: 35,
    image: vetkoek3,
    category: "Traditional",
  },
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
            Fresh ingredients, authentic flavors, and the best kotas in town!
          </p>
        </div>
      </div>

      {/* Menu Grid */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
          {menuItems.map((item) => (
            <Card key={item.id} className="overflow-hidden hover:shadow-xl transition-all duration-300 group">
              <CardHeader className="p-0">
                <div className="aspect-square overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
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
                <AnimatedCartButton
                  onClick={() => handleAddToCart(item)}
                />
              </CardFooter>
            </Card>
          ))}
        </div>

        {/* Call to Action */}
        <div className="text-center mt-12 md:mt-16">
          <h2 className="text-xl md:text-2xl font-bold mb-3 md:mb-4">Ready to Order?</h2>
          <p className="text-sm md:text-base text-muted-foreground mb-4 md:mb-6 max-w-2xl mx-auto px-4">
            Pick your favorites and let us prepare a fresh, delicious meal just for you!
          </p>
          <Button
            size="lg"
            className="bg-gradient-to-r from-kota-red to-kota-yellow hover:from-kota-red/90 hover:to-kota-yellow/90 text-primary-foreground font-semibold px-6 md:px-8 py-3 md:py-4 min-h-[48px] text-base md:text-lg"
          >
            Start Your Order
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Menu;