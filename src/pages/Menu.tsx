import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import kotaImage from "@/assets/menu-kota.jpg";
import smallChipsImage from "/lovable-uploads/ae018fa4-7f1e-465c-9a1c-974cefd33c94.png";
import largeChipsImage from "/lovable-uploads/7b560bc3-854e-4f18-aff3-96d67b88c9f9.png";
import cokeImage from "@/assets/menu-coke.jpg";
import vetkoekImage from "@/assets/menu-vetkoek.jpg";

const menuItems = [
  {
    id: 1,
    name: "Classic Kota",
    description: "Quarter loaf filled with chips, polony, cheese, tomato, and our special sauce",
    price: 25,
    image: kotaImage,
    category: "Main",
  },
  {
    id: 2,
    name: "Small Loaded Slap Chips",
    description: "Golden crispy chips loaded with cheese, mayo, and tomato sauce",
    price: 18,
    image: smallChipsImage,
    category: "Sides",
  },
  {
    id: 5,
    name: "Large Loaded Slap Chips",
    description: "Generous portion of crispy chips with cheese, mayo, and tomato sauce",
    price: 28,
    image: largeChipsImage,
    category: "Sides",
  },
  {
    id: 3,
    name: "Ice Cold Coke",
    description: "Refreshing Coca-Cola to complement your meal",
    price: 12,
    image: cokeImage,
    category: "Drinks",
  },
  {
    id: 4,
    name: "Fresh Vetkoek",
    description: "Traditional fried bread, soft and fluffy - perfect on its own or filled",
    price: 18,
    image: vetkoekImage,
    category: "Traditional",
  },
];

const Menu = () => {
  const handleAddToCart = (item: typeof menuItems[0]) => {
    // Cart functionality will be implemented later
    console.log("Added to cart:", item);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-gradient-to-r from-kota-red to-kota-yellow py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl font-bold text-primary-foreground mb-4">
            Our Delicious Menu
          </h1>
          <p className="text-xl text-primary-foreground/90 max-w-2xl mx-auto">
            Fresh ingredients, authentic flavors, and the best kotas in town!
          </p>
        </div>
      </div>

      {/* Menu Grid */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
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
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-2">
                  <CardTitle className="text-lg">{item.name}</CardTitle>
                  <Badge variant="secondary">{item.category}</Badge>
                </div>
                <p className="text-muted-foreground text-sm mb-4">
                  {item.description}
                </p>
                <div className="text-2xl font-bold text-kota-red">
                  R{item.price}
                </div>
              </CardContent>
              <CardFooter className="p-6 pt-0">
                <Button
                  onClick={() => handleAddToCart(item)}
                  className="w-full bg-gradient-to-r from-kota-red to-kota-yellow hover:from-kota-red/90 hover:to-kota-yellow/90 text-primary-foreground font-semibold"
                  size="lg"
                >
                  Add to Order
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>

        {/* Call to Action */}
        <div className="text-center mt-16">
          <h2 className="text-2xl font-bold mb-4">Ready to Order?</h2>
          <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
            Pick your favorites and let us prepare a fresh, delicious meal just for you!
          </p>
          <Button
            size="lg"
            className="bg-gradient-to-r from-kota-red to-kota-yellow hover:from-kota-red/90 hover:to-kota-yellow/90 text-primary-foreground font-semibold px-8"
          >
            Start Your Order
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Menu;