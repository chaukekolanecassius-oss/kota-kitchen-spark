import React, { useState } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import AnimatedCartButton from "@/components/AnimatedCartButton";
import { useCart } from "@/context/CartContext";
import { useMenuItems } from "@/hooks/useMenuItems";
import { useVendor } from "@/hooks/useVendor";
import Loader from "@/components/Loader";
import { toast } from "sonner";

const Menu = () => {
  const { addItem } = useCart();
  const { data: vendor, isLoading: vendorLoading } = useVendor("kota-kings");
  const { data: menuItems, isLoading: menuLoading } = useMenuItems(vendor?.id);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  if (vendorLoading || menuLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader />
      </div>
    );
  }

  const categories = ["all", ...new Set(menuItems?.map((item) => item.category) || [])];
  const filteredItems = selectedCategory === "all" 
    ? menuItems 
    : menuItems?.filter((item) => item.category === selectedCategory);

  const handleAddToCart = (item: any) => {
    if (!vendor) return;
    
    addItem(
      {
        id: item.id,
        name: item.name,
        price: Number(item.price),
        image: item.image_url || "",
        description: item.description || "",
        category: item.category,
      },
      vendor.id,
      vendor.business_name,
      vendor.slug
    );
  };

  return (
    <div className="min-h-screen bg-background pt-20 pb-12">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Our Menu</h1>
          <p className="text-xl text-muted-foreground">
            Authentic Kota - South Africa's favorite street food!
          </p>
        </div>

        {/* Category Filter */}
        <div className="flex gap-2 mb-8 overflow-x-auto pb-2 justify-center">
          {categories.map((category) => (
            <Badge
              key={category}
              variant={selectedCategory === category ? "default" : "outline"}
              className="cursor-pointer capitalize whitespace-nowrap"
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </Badge>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems?.map((item) => (
            <Card key={item.id} className="overflow-hidden hover:shadow-lg transition-shadow">
              {item.image_url && (
                <div className="w-full h-48 overflow-hidden">
                  <img
                    src={item.image_url}
                    alt={item.name}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                </div>
              )}
              <CardHeader>
                <div className="flex justify-between items-start">
                  <CardTitle className="text-xl">{item.name}</CardTitle>
                  <Badge variant="secondary" className="ml-2">
                    {item.category}
                  </Badge>
                </div>
                <CardDescription>{item.description}</CardDescription>
              </CardHeader>
              <CardFooter className="flex justify-between items-center">
                <span className="text-2xl font-bold text-primary">
                  R{Number(item.price).toFixed(2)}
                </span>
                <AnimatedCartButton onClick={() => handleAddToCart(item)} />
              </CardFooter>
            </Card>
          ))}
        </div>

        {filteredItems?.length === 0 && (
          <div className="text-center py-12">
            <p className="text-xl text-muted-foreground">No items available</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Menu;