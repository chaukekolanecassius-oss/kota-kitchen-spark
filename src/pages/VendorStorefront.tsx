import { useParams } from "react-router-dom";
import { useVendor } from "@/hooks/useVendor";
import { useMenuItems } from "@/hooks/useMenuItems";
import { useCart } from "@/context/CartContext";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Loader from "@/components/Loader";
import { MapPin, Phone, Mail, Clock } from "lucide-react";
import AnimatedCartButton from "@/components/AnimatedCartButton";
import { toast } from "sonner";
import { useState } from "react";

const VendorStorefront = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: vendor, isLoading: vendorLoading } = useVendor(slug || "");
  const { data: menuItems, isLoading: menuLoading } = useMenuItems(vendor?.id);
  const { addItem, canAddFromVendor, vendorName, clearCart } = useCart();
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  if (vendorLoading || menuLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader />
      </div>
    );
  }

  if (!vendor) {
    return (
      <div className="min-h-screen bg-background pt-20 pb-12">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-3xl font-bold">Vendor not found</h1>
        </div>
      </div>
    );
  }

  const categories = ["all", ...new Set(menuItems?.map((item) => item.category) || [])];
  const filteredItems = selectedCategory === "all" 
    ? menuItems 
    : menuItems?.filter((item) => item.category === selectedCategory);

  const handleAddToCart = (item: any) => {
    if (!canAddFromVendor(vendor.id)) {
      toast.error(
        `Your cart contains items from ${vendorName}. Clear cart to order from ${vendor.business_name}?`,
        {
          action: {
            label: "Clear Cart",
            onClick: () => {
              clearCart();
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
              toast.success(`${item.name} added to cart`);
            },
          },
        }
      );
      return;
    }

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
    toast.success(`${item.name} added to cart`);
  };

  return (
    <div className="min-h-screen bg-background pt-20 pb-12">
      {/* Vendor Header */}
      {vendor.banner_url && (
        <div className="w-full h-64 md:h-96 relative">
          <img
            src={vendor.banner_url}
            alt={vendor.business_name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent" />
        </div>
      )}

      <div className="container mx-auto px-4 -mt-20 relative z-10">
        <Card className="mb-8">
          <CardHeader>
            <div className="flex items-start justify-between flex-wrap gap-4">
              <div className="flex-1">
                <CardTitle className="text-3xl md:text-4xl mb-2">
                  {vendor.business_name}
                </CardTitle>
                <CardDescription className="text-lg">
                  {vendor.description}
                </CardDescription>
              </div>
              {vendor.logo_url && (
                <img
                  src={vendor.logo_url}
                  alt={`${vendor.business_name} logo`}
                  className="w-24 h-24 rounded-full object-cover border-4 border-background shadow-lg"
                />
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {vendor.location && (
                <div className="flex items-center text-sm">
                  <MapPin className="h-5 w-5 mr-2 text-muted-foreground" />
                  {vendor.location}
                </div>
              )}
              {vendor.phone && (
                <div className="flex items-center text-sm">
                  <Phone className="h-5 w-5 mr-2 text-muted-foreground" />
                  {vendor.phone}
                </div>
              )}
              {vendor.email && (
                <div className="flex items-center text-sm">
                  <Mail className="h-5 w-5 mr-2 text-muted-foreground" />
                  {vendor.email}
                </div>
              )}
            </div>
            <div className="flex items-center mt-4">
              <Clock className="h-5 w-5 mr-2 text-muted-foreground" />
              <Badge variant="secondary">Open Now</Badge>
            </div>
          </CardContent>
        </Card>

        {/* Category Filter */}
        <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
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

        {/* Menu Items */}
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
            <p className="text-xl text-muted-foreground">No items available in this category</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default VendorStorefront;
