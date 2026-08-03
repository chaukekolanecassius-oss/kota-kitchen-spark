import React, { useRef, useCallback, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ShoppingCart, Plus, Minus, ChevronRight } from "lucide-react";
import { useCart } from "@/context/CartContext";
import AnimatedDeleteButton from "./AnimatedDeleteButton";
import AnimatedCheckoutButton from "./AnimatedCheckoutButton";
import { SmartImage } from "@/components/ui/smart-image";

interface CartDrawerProps {
  trigger?: ReactNode;
}

const CartDrawer = ({ trigger }: CartDrawerProps) => {
  const { items, total, itemCount, updateQuantity, removeItem, clearCart } = useCart();
  const navigate = useNavigate();
  const [open, setOpen] = React.useState(false);
  
  
  // Swipe gesture handling
  const touchStartX = useRef<number>(0);
  const touchEndX = useRef<number>(0);
  const minSwipeDistance = 50;

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  }, []);

  const handleTouchEnd = useCallback(() => {
    const swipeDistance = touchEndX.current - touchStartX.current;
    // Swipe right to close (since sheet opens from right)
    if (swipeDistance > minSwipeDistance) {
      setOpen(false);
    }
    // Reset
    touchStartX.current = 0;
    touchEndX.current = 0;
  }, []);

  const handleProceedToCheckout = () => {
    setOpen(false);
    navigate('/order');
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm" className="relative">
            <ShoppingCart className="h-4 w-4" />
            {itemCount > 0 && (
              <Badge
                variant="destructive"
                className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center text-xs"
              >
                {itemCount}
              </Badge>
            )}
          </Button>
        )}
      </SheetTrigger>
      <SheetContent
        className="w-full sm:max-w-md flex flex-col h-full pt-12 z-[1200]"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Swipe indicator - visible only on mobile */}
        <div className="md:hidden flex flex-col items-center justify-center py-2 mb-2">
          <div className="w-10 h-1 bg-muted-foreground/30 rounded-full mb-2" />
          <div className="flex items-center gap-1 text-muted-foreground text-xs">
            <ChevronRight className="h-3 w-3 animate-[pulse_1.5s_ease-in-out_infinite]" />
            <span>Swipe right to close</span>
          </div>
        </div>
        
        <SheetHeader className="flex-shrink-0 pb-4 pr-8">
          <SheetTitle className="text-lg md:text-xl">Your Cart ({itemCount} items)</SheetTitle>
        </SheetHeader>
        
        <div className="flex-1 flex flex-col min-h-0 mt-2">
          {items.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <ShoppingCart className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground text-sm md:text-base">Your cart is empty</p>
              </div>
            </div>
          ) : (
            <>
              {/* Scrollable cart items */}
              <div className="flex-1 overflow-y-auto overflow-x-visible space-y-3 pr-2">
                {items.map((item) => (
                  <Card key={item.id}>
                    <CardContent className="p-3 md:p-4">
                      <div className="flex items-start space-x-3">
                        <SmartImage
                          src={item.image}
                          alt={item.name}
                          width={64}
                          height={64}
                          className="w-full h-full object-cover"
                          wrapperClassName="w-12 h-12 md:w-16 md:h-16 rounded-md flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-sm md:text-base truncate">{item.name}</h4>
                          <p className="text-xs md:text-sm text-muted-foreground">R{item.price}</p>
                          
                          <div className="flex items-center justify-between mt-2">
                            <div className="flex items-center space-x-2">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 w-7 md:h-8 md:w-8 p-0"
                                onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              >
                                <Minus className="h-3 w-3" />
                              </Button>
                              <span className="w-6 md:w-8 text-center text-xs md:text-sm">{item.quantity}</span>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 w-7 md:h-8 md:w-8 p-0"
                                onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              >
                                <Plus className="h-3 w-3" />
                              </Button>
                            </div>
                            
                            <AnimatedDeleteButton 
                              onClick={() => removeItem(item.id)}
                            />
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
              
              {/* Fixed footer with total and buttons */}
              <div className="flex-shrink-0 border-t pt-20 mt-4 bg-background relative z-10">
                <div className="space-y-2">
                  <AnimatedCheckoutButton onClick={handleProceedToCheckout} />
                  <Button 
                    variant="outline" 
                    className="w-full min-h-[44px] text-sm md:text-base" 
                    onClick={clearCart}
                  >
                    Clear Cart
                  </Button>
                </div>
                
                <div className="flex justify-between items-center font-semibold text-base md:text-lg pt-4 mt-4 border-t">
                  <span>Total:</span>
                  <span className="text-kota-green">R{total.toFixed(2)}</span>
                </div>
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default CartDrawer;