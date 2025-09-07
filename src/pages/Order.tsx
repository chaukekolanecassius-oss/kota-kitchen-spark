import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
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
  // Kotas
  { id: 1, name: "Gourmet Kota Tower", price: 45, image: kota1, category: "Premium" },
  { id: 9, name: "Ultimate Bacon Kota", price: 55, image: kota2, category: "Premium" },
  { id: 10, name: "Deluxe Kota Special", price: 40, image: kota3, category: "Main" },
  { id: 11, name: "Triple Stack Kota", price: 60, image: kota4, category: "Premium" },
  { id: 12, name: "Classic Loaded Kota", price: 35, image: kota5, category: "Main" },
  
  // Loaded Chips
  { id: 2, name: "Small Loaded Slap Chips", price: 18, image: loadedChips1, category: "Sides" },
  { id: 5, name: "Medium Loaded Slap Chips", price: 22, image: loadedChips2, category: "Sides" },
  { id: 6, name: "Large Loaded Slap Chips", price: 28, image: loadedChips3, category: "Sides" },
  { id: 7, name: "Extra Large Loaded Chips", price: 35, image: loadedChips4, category: "Sides" },
  { id: 8, name: "Ultimate Loaded Chips", price: 40, image: loadedChips5, category: "Sides" },
  
  // Cold Drinks
  { id: 3, name: "Ice Cold Coca-Cola", price: 12, image: coldDrinks, category: "Drinks" },
  { id: 15, name: "Orange Fanta", price: 12, image: coldDrinks, category: "Drinks" },
  { id: 16, name: "Sprite", price: 12, image: coldDrinks, category: "Drinks" },
  { id: 17, name: "Creme Soda", price: 12, image: coldDrinks, category: "Drinks" },
  
  // Vetkoek
  { id: 4, name: "Fresh Golden Vetkoek", price: 15, image: vetkoek1, category: "Traditional" },
  { id: 13, name: "Crispy Vetkoek Basket", price: 25, image: vetkoek2, category: "Traditional" },
  { id: 14, name: "Premium Vetkoek Platter", price: 35, image: vetkoek3, category: "Traditional" },
];

interface CartItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
  category: string;
  image: string;
}

const Order = () => {
  const { toast } = useToast();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerInfo, setCustomerInfo] = useState({
    name: "",
    phone: "",
    deliveryOption: "",
    address: "",
    notes: "",
  });

  const addToCart = (item: typeof menuItems[0]) => {
    const existingItem = cart.find(cartItem => cartItem.id === item.id);
    if (existingItem) {
      setCart(cart.map(cartItem =>
        cartItem.id === item.id
          ? { ...cartItem, quantity: cartItem.quantity + 1 }
          : cartItem
      ));
    } else {
      setCart([...cart, { ...item, quantity: 1 }]);
    }
    toast({
      title: "Added to cart!",
      description: `${item.name} has been added to your order.`,
    });
  };

  const updateQuantity = (id: number, newQuantity: number) => {
    if (newQuantity === 0) {
      removeFromCart(id);
    } else {
      setCart(cart.map(item =>
        item.id === id ? { ...item, quantity: newQuantity } : item
      ));
    }
  };

  const removeFromCart = (id: number) => {
    setCart(cart.filter(item => item.id !== id));
  };

  const getTotalPrice = () => {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      toast({
        title: "Empty Cart",
        description: "Please add items to your cart before placing an order.",
        variant: "destructive",
      });
      return;
    }
    
    toast({
      title: "Order Placed!",
      description: "Thank you! We'll call you to confirm your order details.",
    });
    
    // Reset form and cart
    setCart([]);
    setCustomerInfo({ name: "", phone: "", deliveryOption: "", address: "", notes: "" });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-gradient-to-r from-kota-red to-kota-yellow py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl font-bold text-primary-foreground mb-4">
            Place Your Order
          </h1>
          <p className="text-xl text-primary-foreground/90 max-w-2xl mx-auto">
            Select your favorites and we'll prepare them fresh for you!
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Menu Selection */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5" />
                  Select Your Items
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {menuItems.map((item) => (
                    <div key={item.id} className="flex items-center space-x-4 p-4 border rounded-lg hover:bg-accent transition-colors">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-16 h-16 object-cover rounded-md"
                      />
                      <div className="flex-1">
                        <h3 className="font-semibold text-sm">{item.name}</h3>
                        <Badge variant="secondary" className="text-xs mb-1">{item.category}</Badge>
                        <p className="text-lg font-bold text-kota-red">R{item.price}</p>
                      </div>
                      <Button
                        onClick={() => addToCart(item)}
                        size="sm"
                        className="bg-gradient-to-r from-kota-red to-kota-yellow hover:from-kota-red/90 hover:to-kota-yellow/90"
                      >
                        Add
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Cart and Order Form */}
          <div className="space-y-6">
            {/* Cart Summary */}
            <Card>
              <CardHeader>
                <CardTitle>Your Order</CardTitle>
              </CardHeader>
              <CardContent>
                {cart.length === 0 ? (
                  <p className="text-muted-foreground text-center py-4">
                    Your cart is empty. Add some delicious items!
                  </p>
                ) : (
                  <div className="space-y-4">
                    {cart.map((item) => (
                      <div key={item.id} className="flex items-center space-x-2">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-12 h-12 object-cover rounded"
                        />
                        <div className="flex-1">
                          <h4 className="font-medium">{item.name}</h4>
                          <p className="text-sm text-muted-foreground">R{item.price} each</p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="w-8 text-center">{item.quantity}</span>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => removeFromCart(item.id)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                    <Separator />
                    <div className="flex justify-between items-center font-bold text-lg">
                      <span>Total:</span>
                      <span className="text-kota-red">R{getTotalPrice()}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Customer Information Form */}
            <Card>
              <CardHeader>
                <CardTitle>Your Details</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmitOrder} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Your Name</Label>
                    <Input
                      id="name"
                      value={customerInfo.name}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, name: e.target.value })}
                      placeholder="Enter your name"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={customerInfo.phone}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, phone: e.target.value })}
                      placeholder="Your phone number"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="delivery">Delivery Option</Label>
                    <Select
                      value={customerInfo.deliveryOption}
                      onValueChange={(value) => setCustomerInfo({ ...customerInfo, deliveryOption: value })}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Choose pickup or delivery" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pickup">Pickup</SelectItem>
                        <SelectItem value="delivery">Delivery</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {customerInfo.deliveryOption === "delivery" && (
                    <div className="space-y-2">
                      <Label htmlFor="address">Delivery Address</Label>
                      <Textarea
                        id="address"
                        value={customerInfo.address}
                        onChange={(e) => setCustomerInfo({ ...customerInfo, address: e.target.value })}
                        placeholder="Enter your full delivery address"
                        rows={2}
                        required={customerInfo.deliveryOption === "delivery"}
                      />
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="notes">Special Notes (Optional)</Label>
                    <Textarea
                      id="notes"
                      value={customerInfo.notes}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, notes: e.target.value })}
                      placeholder="Any special requests or dietary requirements?"
                      rows={2}
                    />
                  </div>
                  <Button
                    type="submit"
                    size="lg"
                    className="w-full bg-gradient-to-r from-kota-red to-kota-yellow hover:from-kota-red/90 hover:to-kota-yellow/90 text-primary-foreground font-semibold"
                  >
                    Place Order
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Order;