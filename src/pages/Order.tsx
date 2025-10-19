import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Minus, Plus, ShoppingCart } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import AnimatedOrderButton from "@/components/AnimatedOrderButton";
import AnimatedDeleteButton from "@/components/AnimatedDeleteButton";
import DeliveryGroupStatus from "@/components/DeliveryGroupStatus";
import VoiceInterface from "@/components/VoiceInterface";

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
  const navigate = useNavigate();
  const { items, total, updateQuantity, removeItem, clearCart } = useCart();
  const { user, profile, loading } = useAuth();
  const [customerInfo, setCustomerInfo] = useState({
    name: "",
    phone: "",
    deliveryOption: "",
    address: "",
    notes: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deliveryGroupFee, setDeliveryGroupFee] = useState<number | null>(null);
  const [showVoiceInterface, setShowVoiceInterface] = useState(false);
  const [currentOrderId, setCurrentOrderId] = useState<string | null>(null);

  // Fetch current delivery group fee for delivery orders
  useEffect(() => {
    if (customerInfo.deliveryOption === 'delivery') {
      const fetchGroupFee = async () => {
        try {
          const { data, error } = await supabase
            .from('delivery_groups')
            .select('delivery_fee_per_person')
            .in('status', ['waiting', 'active'])
            .order('created_at', { ascending: true })
            .limit(1)
            .maybeSingle();

          if (error) throw error;
          setDeliveryGroupFee(data?.delivery_fee_per_person || null);
        } catch (error) {
          console.error('Error fetching delivery group fee:', error);
        }
      };

      fetchGroupFee();
      
      // Subscribe to real-time updates
      const channel = supabase
        .channel('delivery-fee-updates')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'delivery_groups',
            filter: 'status=in.(waiting,active)'
          },
          () => {
            fetchGroupFee();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    } else {
      setDeliveryGroupFee(null);
    }
  }, [customerInfo.deliveryOption]);

  // Calculate delivery fee and final total
  const deliveryFee = customerInfo.deliveryOption === 'delivery' 
    ? (deliveryGroupFee || 50) // Default R50 for first customer, then splits as more join
    : 0;
  const finalTotal = total + deliveryFee;

  // Check if all required fields are filled
  const isFormValid = customerInfo.name.trim() !== '' && 
                     customerInfo.phone.trim() !== '' && 
                     customerInfo.deliveryOption !== '' &&
                     (customerInfo.deliveryOption !== 'delivery' || 
                      customerInfo.address.trim() !== '');

  // Redirect to auth if not logged in
  useEffect(() => {
    if (!loading && !user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to place an order.",
        variant: "destructive",
      });
      navigate("/auth");
    }
  }, [user, loading, navigate, toast]);

  // Pre-fill customer info from profile
  useEffect(() => {
    if (profile) {
      setCustomerInfo(prev => ({
        ...prev,
        name: profile.full_name || prev.name,
      }));
    }
  }, [profile]);

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to place an order.",
        variant: "destructive",
      });
      navigate("/auth");
      return;
    }

    if (items.length === 0) {
      toast({
        title: "Empty Cart",
        description: "Please add items to your cart before placing an order.",
        variant: "destructive",
      });
      return;
    }

    // Validate required fields
    if (!customerInfo.name || !customerInfo.phone || !customerInfo.deliveryOption) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields (Name, Phone, Delivery Option).",
        variant: "destructive",
      });
      return;
    }

    // Validate delivery address if delivery is selected
    if (customerInfo.deliveryOption === 'delivery' && !customerInfo.address) {
      toast({
        title: "Missing Delivery Information",
        description: "Please provide a delivery address.",
        variant: "destructive",
      });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // Get or create delivery group if delivery is selected
      let deliveryGroupId = null;
      if (customerInfo.deliveryOption === 'delivery') {
        const { data: groupId, error: groupError } = await supabase
          .rpc('get_or_create_delivery_group');

        if (groupError) {
          console.error('Error getting delivery group:', groupError);
          toast({
            title: "Delivery Group Error",
            description: "Unable to assign delivery group. Please try again.",
            variant: "destructive",
          });
          setIsSubmitting(false);
          return;
        }
        
        deliveryGroupId = groupId;
      }

      // Prepare delivery data
      const deliveryData = customerInfo.deliveryOption === 'delivery' ? {
        address: customerInfo.address,
      } : null;

      // Debug logging
      console.log('Order submission data:', {
        user_id: user.id,
        customer_name: customerInfo.name,
        customer_phone: customerInfo.phone,
        delivery_option: customerInfo.deliveryOption,
        delivery_address: deliveryData?.address,
        special_notes: customerInfo.notes || null,
        order_items: items,
        total_amount: finalTotal,
      });

      const { data: orderData, error } = await supabase
        .from('orders')
        .insert({
          user_id: user.id,
          customer_name: customerInfo.name,
          customer_phone: customerInfo.phone,
          delivery_option: customerInfo.deliveryOption,
          delivery_address: deliveryData?.address || null,
          delivery_group_id: deliveryGroupId,
          special_notes: customerInfo.notes || null,
          order_items: items as any,
          total_amount: finalTotal,
        })
        .select()
        .single();

      const newOrderId = orderData?.id;

      if (error) {
        console.error('Order submission error:', error);
        toast({
          title: "Order Failed",
          description: "There was an error placing your order. Please try again.",
          variant: "destructive",
        });
        return;
      }

      // Notify admins of new order via push notification
      try {
        await supabase.functions.invoke('notify-admins-new-order', {
          body: {
            customerName: customerInfo.name,
            orderTotal: finalTotal.toFixed(2)
          }
        });
      } catch (notifError) {
        console.error('Error notifying admins:', notifError);
        // Don't block order placement if notification fails
      }

      // Send push notification to customer
      try {
        await supabase.functions.invoke('send-push-notification', {
          body: {
            userId: user.id,
            title: "Order Confirmed! 🎉",
            body: `Your order has been received! We'll notify you when it's ready.`,
          },
        });
      } catch (pushError) {
        console.error('Error sending push notification:', pushError);
      }

      // Trigger call to customer: try Twilio, fallback to VAPI
      console.log('Triggering Twilio call for order:', newOrderId);
      try {
        await supabase.functions.invoke('trigger-twilio-call', {
          body: {
            orderId: newOrderId,
            customerPhone: customerInfo.phone,
            customerName: customerInfo.name,
          },
        });
        console.log('Twilio call initiated successfully');
      } catch (twilioError) {
        console.error('Error triggering Twilio call, falling back to VAPI:', twilioError);
        try {
          await supabase.functions.invoke('trigger-vapi-call', {
            body: {
              orderId: newOrderId,
              customerPhone: customerInfo.phone,
              customerName: customerInfo.name,
            },
          });
          console.log('VAPI call initiated successfully');
        } catch (vapiError) {
          console.error('Error triggering VAPI call:', vapiError);
          toast({
            title: 'Call Failed',
            description: 'We could not place the confirmation call. We will still prepare your order.',
            variant: 'destructive',
          });
        }
      }

      // Send appreciation notification to customer
      try {
        const appreciationMessages = [
          `Thank you ${customerInfo.name}! 🎉 Your order of R${finalTotal.toFixed(2)} is confirmed. We'll call you shortly!`,
          `Order received, ${customerInfo.name}! ✨ Your R${finalTotal.toFixed(2)} order is being prepared. Expect our call soon!`,
          `Awesome choice, ${customerInfo.name}! 🔥 Your R${finalTotal.toFixed(2)} order is locked in. We'll be in touch!`,
          `Thanks ${customerInfo.name}! 🙌 We've got your R${finalTotal.toFixed(2)} order. A call is coming your way soon!`,
          `Order confirmed, ${customerInfo.name}! 🎊 R${finalTotal.toFixed(2)} - we'll ring you shortly to finalize!`,
          `You're all set, ${customerInfo.name}! 💯 Your R${finalTotal.toFixed(2)} order is ready. Call incoming!`,
          `Great taste, ${customerInfo.name}! 🌟 Your R${finalTotal.toFixed(2)} order is confirmed. We'll call soon!`
        ];
        
        const randomMessage = appreciationMessages[Math.floor(Math.random() * appreciationMessages.length)];
        
        await supabase.functions.invoke('send-push-notification', {
          body: {
            userId: user.id,
            title: "Order Confirmed!",
            body: randomMessage,
            url: "/orders"
          }
        });
      } catch (notifError) {
        console.error('Error sending customer notification:', notifError);
        // Don't block order placement if notification fails
      }

      // Show voice interface instead of external call
      setCurrentOrderId(newOrderId);
      setShowVoiceInterface(true);
      
      toast({
        title: "Order Placed Successfully! 🎉",
        description: "Please confirm your order details with Cassius using voice.",
      });
      
      // Reset form and cart
      clearCart();
      setCustomerInfo({ 
        name: "", 
        phone: "", 
        deliveryOption: "", 
        address: "", 
        notes: ""
      });
      
    } catch (error) {
      console.error('Unexpected error:', error);
      toast({
        title: "Order Failed",
        description: "There was an unexpected error. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Show loading while checking auth
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-kota-red mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Redirect if not authenticated (handled by useEffect, but this is a fallback)
  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Voice Interface Modal */}
      {showVoiceInterface && currentOrderId && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <VoiceInterface 
              orderId={currentOrderId}
              customerName={profile?.full_name || 'Customer'}
              autoStart={true}
              onClose={() => {
                setShowVoiceInterface(false);
                setCurrentOrderId(null);
                navigate('/');
              }}
            />
        </div>
      )}

      {/* Header */}
      <div className="bg-gradient-to-r from-kota-red to-kota-yellow py-12 md:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-primary-foreground mb-4">
            Place Your Order
          </h1>
          <p className="text-lg md:text-xl text-primary-foreground/90 max-w-2xl mx-auto">
            Select your favorites and we'll prepare them fresh for you!
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 md:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 md:gap-8">

          {/* Cart and Order Form */}
          <div className="lg:col-span-1 xl:col-span-2 space-y-6">
            
            {/* Delivery Group Status - Only show if delivery is selected */}
            {customerInfo.deliveryOption === 'delivery' && (
              <DeliveryGroupStatus showForCustomer={true} />
            )}
            {/* Cart Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg md:text-xl">Your Order</CardTitle>
              </CardHeader>
              <CardContent>
                {items.length === 0 ? (
                  <p className="text-muted-foreground text-center py-6 text-sm md:text-base">
                    Your cart is empty. Add some delicious items!
                  </p>
                ) : (
                  <div className="space-y-4">
                    {items.map((item) => (
                      <div key={item.id} className="flex items-center space-x-3 py-2">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-12 h-12 md:w-14 md:h-14 object-cover rounded flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-sm md:text-base truncate">{item.name}</h4>
                          <p className="text-xs md:text-sm text-muted-foreground">R{item.price} each</p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="h-8 w-8 p-0 md:h-9 md:w-9"
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="w-6 md:w-8 text-center text-sm">{item.quantity}</span>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="h-8 w-8 p-0 md:h-9 md:w-9"
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                          <AnimatedDeleteButton 
                            onClick={() => removeItem(item.id)}
                          />
                        </div>
                      </div>
                    ))}
                    <Separator />
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span>Subtotal:</span>
                        <span>R{total.toFixed(2)}</span>
                      </div>
                      {customerInfo.deliveryOption === 'delivery' && (
                        <div className="flex justify-between items-center">
                          <span>Delivery Fee:</span>
                          <span>R{deliveryFee.toFixed(2)}</span>
                        </div>
                      )}
                      <Separator />
                      <div className="flex justify-between items-center font-bold text-lg md:text-xl">
                        <span>Total:</span>
                        <span className="text-kota-red">R{finalTotal.toFixed(2)}</span>
                      </div>
                      <div className="mt-3 pt-3 border-t border-border/50">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Payment Method:</span>
                          <Badge variant="outline" className="font-medium">
                            Cash on Delivery
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Customer Information Form */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg md:text-xl">Your Details</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmitOrder} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Your Name *</Label>
                      <Input
                        id="name"
                        value={customerInfo.name}
                        onChange={(e) => setCustomerInfo({ ...customerInfo, name: e.target.value })}
                        placeholder="Enter your name"
                        className="min-h-[44px]"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number *</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={customerInfo.phone}
                        onChange={(e) => setCustomerInfo({ ...customerInfo, phone: e.target.value })}
                        placeholder="Your phone number"
                        className="min-h-[44px]"
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="delivery">Delivery Option *</Label>
                    <Select
                      value={customerInfo.deliveryOption}
                      onValueChange={(value) => setCustomerInfo({ ...customerInfo, deliveryOption: value })}
                      required
                    >
                      <SelectTrigger className="min-h-[44px]">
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
                      <Label htmlFor="address">
                        Delivery Address * {deliveryGroupFee && `(R${deliveryGroupFee.toFixed(2)} group delivery fee)`}
                      </Label>
                      <Textarea
                        id="address"
                        value={customerInfo.address}
                        onChange={(e) => setCustomerInfo({ ...customerInfo, address: e.target.value })}
                        placeholder="Enter your full delivery address"
                        rows={2}
                        className="min-h-[88px] resize-none"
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
                      className="min-h-[88px] resize-none"
                    />
                  </div>
                  <div className="flex justify-center pt-4">
                    <AnimatedOrderButton
                      onClick={() => handleSubmitOrder({ preventDefault: () => {} } as React.FormEvent)}
                      disabled={items.length === 0 || isSubmitting || !isFormValid}
                    />
                  </div>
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