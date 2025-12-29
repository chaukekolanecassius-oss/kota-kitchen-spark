import React, { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { useConversation } from "@elevenlabs/react";
import { supabase } from "@/integrations/supabase/cloudClient";
import { Button } from "@/components/ui/button";
import { Mic, MicOff, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/context/CartContext";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  category: string;
  image_url: string | null;
}

interface Vendor {
  id: string;
  business_name: string;
  place: string | null;
  description: string | null;
}

export function RufusVoiceAgent() {
  const [isConnecting, setIsConnecting] = useState(false);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [currentStore, setCurrentStore] = useState<Vendor | null>(null);
  const [enabled, setEnabled] = useState(() => {
    const stored = localStorage.getItem("rufus-enabled");
    // Default: disabled
    return stored === null ? false : stored === "true";
  });

  const { items: cartItems, addItem, removeItem, clearCart, total } = useCart();
  const navigate = useNavigate();
  const { profile } = useAuth();

  // Use refs to access current values in client tools without causing re-renders
  const menuItemsRef = useRef<MenuItem[]>([]);
  const currentStoreRef = useRef<Vendor | null>(null);
  const cartItemsRef = useRef(cartItems);
  const totalRef = useRef(total);

  // Keep refs in sync
  useEffect(() => {
    menuItemsRef.current = menuItems;
  }, [menuItems]);

  useEffect(() => {
    currentStoreRef.current = currentStore;
  }, [currentStore]);

  useEffect(() => {
    cartItemsRef.current = cartItems;
    totalRef.current = total;
  }, [cartItems, total]);

  // Fetch store and menu items based on user's selected store
  useEffect(() => {
    const fetchStoreAndMenu = async () => {
      if (!profile?.nearest_shop) {
        setMenuItems([]);
        setCurrentStore(null);
        return;
      }

      // Fetch vendor/store details
      const { data: vendorData } = await supabase
        .from("vendors")
        .select("id, business_name, place, description")
        .eq("id", profile.nearest_shop)
        .eq("status", "approved")
        .maybeSingle();

      if (vendorData) {
        setCurrentStore(vendorData);

        // Fetch menu items for this specific store
        const { data: menuData } = await supabase
          .from("menu_items")
          .select("id, name, description, price, category, image_url")
          .eq("vendor_id", profile.nearest_shop)
          .eq("is_available", true)
          .order("category");

        if (menuData) setMenuItems(menuData);
      }
    };
    fetchStoreAndMenu();
  }, [profile?.nearest_shop]);

  // Listen for storage changes (from Settings page)
  useEffect(() => {
    const handler = () => {
      const stored = localStorage.getItem("rufus-enabled");
      setEnabled(stored === null ? false : stored === "true");
    };
    window.addEventListener("storage", handler);
    const interval = setInterval(handler, 500);
    return () => {
      window.removeEventListener("storage", handler);
      clearInterval(interval);
    };
  }, []);

  // Memoized client tools that use refs to access current values
  const clientTools = useMemo(() => ({
    addToCart: (params: { itemName: string; quantity?: number }) => {
      const store = currentStoreRef.current;
      const items = menuItemsRef.current;
      const cart = cartItemsRef.current;
      
      if (!store) {
        return "You haven't selected a store yet. Please go to Settings to choose your nearest store first.";
      }
      const item = items.find(
        (m) => m.name.toLowerCase().includes(params.itemName.toLowerCase())
      );
      if (!item) {
        const availableItems = items.slice(0, 5).map(m => m.name).join(", ");
        return `Sorry, I couldn't find "${params.itemName}" on the ${store.business_name} menu. Available items include: ${availableItems}.`;
      }
      const qty = params.quantity || 1;
      for (let i = 0; i < qty; i++) {
        addItem({
          id: item.id,
          name: item.name,
          price: item.price,
          image: item.image_url || "",
          description: item.description || "",
          category: item.category,
        });
      }
      toast.success(`Added ${qty}x ${item.name} to cart`);
      return `I've added ${qty} ${item.name} from ${store.business_name} to your cart at R${item.price} each. Your cart now has ${cart.length + qty} items.`;
    },

    removeFromCart: (params: { itemName: string }) => {
      const cart = cartItemsRef.current;
      const cartItem = cart.find(
        (c) => c.name.toLowerCase().includes(params.itemName.toLowerCase())
      );
      if (!cartItem) {
        return `I couldn't find "${params.itemName}" in your cart.`;
      }
      removeItem(cartItem.id);
      toast.info(`Removed ${cartItem.name} from cart`);
      return `I've removed ${cartItem.name} from your cart.`;
    },

    viewCart: () => {
      const cart = cartItemsRef.current;
      const cartTotal = totalRef.current;
      if (cart.length === 0) {
        return "Your cart is empty. Would you like to order something?";
      }
      const itemsList = cart
        .map((item) => `${item.quantity}x ${item.name} at R${item.price}`)
        .join(", ");
      return `Your cart contains: ${itemsList}. Total: R${cartTotal}. Would you like to checkout?`;
    },

    clearCart: () => {
      clearCart();
      toast.info("Cart cleared");
      return "I've cleared your cart.";
    },

    getMenuItems: (params: { category?: string }) => {
      const store = currentStoreRef.current;
      const allItems = menuItemsRef.current;
      
      if (!store) {
        return "You haven't selected a store yet. Please go to Settings to choose your nearest store.";
      }
      let items = allItems;
      if (params.category) {
        items = allItems.filter(
          (m) => m.category.toLowerCase() === params.category?.toLowerCase()
        );
      }
      if (items.length === 0) {
        return "No items found in that category.";
      }
      const categories = [...new Set(allItems.map((m) => m.category))];
      const itemsList = items
        .slice(0, 10)
        .map((m) => `${m.name} - R${m.price}`)
        .join(", ");
      return `At ${store.business_name}, available ${params.category || "menu"} items: ${itemsList}. Categories: ${categories.join(", ")}.`;
    },

    getStoreInfo: () => {
      const store = currentStoreRef.current;
      if (!store) {
        return "You haven't selected a store yet. Please go to Settings to choose your nearest store.";
      }
      return `You're ordering from ${store.business_name}${store.place ? ` in ${store.place}` : ""}. ${store.description || ""}`;
    },

    goToCheckout: () => {
      const cart = cartItemsRef.current;
      const cartTotal = totalRef.current;
      if (cart.length === 0) {
        return "Your cart is empty. Add some items first!";
      }
      navigate("/order");
      return `Taking you to checkout. Your total is R${cartTotal}.`;
    },

    goToMenu: () => {
      navigate("/menu");
      return "Taking you to the menu page where you can browse all items.";
    },

    goToSettings: () => {
      navigate("/settings");
      return "Taking you to settings where you can select your store.";
    },
  }), [addItem, removeItem, clearCart, navigate]);

  const conversation = useConversation({
    clientTools,
    onConnect: () => {
      const store = currentStoreRef.current;
      console.log("Connected to Rufus at store:", store?.business_name);
      toast.success(`Rufus is ready to help${store ? ` at ${store.business_name}` : ""}!`);
    },
    onDisconnect: () => {
      console.log("Disconnected from Rufus");
    },
    onMessage: (message) => {
      console.log("Message from Rufus:", message);
    },
    onError: (error) => {
      console.error("Rufus error:", error);
      toast.error("Connection error. Please try again.");
    },
  });

  const startConversation = useCallback(async () => {
    if (isConnecting) return;

    const store = currentStoreRef.current;
    if (!store) {
      toast.error("Please select your nearest store in Settings first.");
      navigate("/settings");
      return;
    }

    setIsConnecting(true);

    // Safety: if the connection hangs, reset the UI
    const timeoutId = window.setTimeout(() => {
      if (conversation.status !== "connected") {
        setIsConnecting(false);
        toast.error("Rufus is taking too long to connect. Please try again.");
      }
    }, 15000);

    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });

      const { data, error } = await supabase.functions.invoke(
        "elevenlabs-conversation-token"
      );

      if (error) {
        const res = (error as any)?.context as Response | undefined;
        if (res) {
          try {
            const maybeJson = await res.clone().json();
            const msg =
              (maybeJson?.error as string | undefined) ||
              (maybeJson?.message as string | undefined) ||
              error.message;
            const hint = maybeJson?.hint as string | undefined;
            throw new Error(hint ? `${msg} (${hint})` : msg);
          } catch {
            // fallback
          }
        }
        throw new Error(error.message || "Failed to get conversation token");
      }

      if (!data?.token) {
        throw new Error("No token received");
      }

      await conversation.startSession({
        conversationToken: data.token,
        connectionType: "webrtc",
      });
    } catch (error) {
      console.error("Failed to start conversation:", error);
      if (error instanceof Error && error.name === "NotAllowedError") {
        toast.error(
          "Microphone access required. Please enable it in your browser settings."
        );
      } else {
        toast.error(
          error instanceof Error ? error.message : "Failed to connect to Rufus"
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsConnecting(false);
    }
  }, [conversation, isConnecting, navigate]);

  const stopConversation = useCallback(async () => {
    await conversation.endSession();
    toast.info("Conversation ended");
  }, [conversation]);

  const isConnected = conversation.status === "connected";

  if (!enabled) return null;

  return (
    <div className="fixed bottom-24 right-4 z-50 flex flex-col items-end gap-2">
      {/* Status indicator */}
      {isConnected && (
        <div className="bg-background/95 backdrop-blur-sm border border-border rounded-lg px-4 py-2 shadow-lg flex items-center gap-2">
          <Volume2
            className={`h-4 w-4 ${
              conversation.isSpeaking
                ? "text-primary animate-pulse"
                : "text-muted-foreground"
            }`}
          />
          <span className="text-sm text-foreground">
            {conversation.isSpeaking ? "Rufus is speaking..." : "Listening..."}
          </span>
        </div>
      )}

      {/* Main button */}
      <Button
        onClick={isConnected ? stopConversation : startConversation}
        disabled={isConnecting}
        size="lg"
        className={`rounded-full h-14 w-14 shadow-lg transition-all duration-300 ${
          isConnected
            ? "bg-destructive hover:bg-destructive/90"
            : "bg-primary hover:bg-primary/90"
        }`}
      >
        {isConnecting ? (
          <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : isConnected ? (
          <MicOff className="h-6 w-6" />
        ) : (
          <Mic className="h-6 w-6" />
        )}
      </Button>

      {/* Label */}
      {!isConnected && !isConnecting && (
        <span className="text-xs text-muted-foreground bg-background/80 px-2 py-1 rounded">
          Talk to Rufus
        </span>
      )}
    </div>
  );
}
