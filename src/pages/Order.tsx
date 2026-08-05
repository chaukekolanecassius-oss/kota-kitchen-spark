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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Minus, Plus, ShoppingCart, FlaskConical, CreditCard, Loader2, Zap, AlertTriangle, ArrowLeft, MapPin, Banknote } from "lucide-react";

import { useCart } from "@/context/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/cloudClient";
import AnimatedOrderButton from "@/components/AnimatedOrderButton";
import AnimatedDeleteButton from "@/components/AnimatedDeleteButton";
import DeliveryGroupStatus from "@/components/DeliveryGroupStatus";
import { OrderReceipt } from "@/components/OrderReceipt";
import { isDemoVendor, DEMO_ORDER_MESSAGE } from "@/hooks/useDemoStore";
import { EFTPaymentSheet, VendorEFTDetails } from "@/components/EFTPaymentSheet";
import AnimatedPayButton from "@/components/AnimatedPayButton";
import AnimatedCheckoutCard from "@/components/AnimatedCheckoutCard";
import CancelledPaymentCard from "@/components/CancelledPaymentCard";
import { toast } from "sonner";
import { OrderTypeSelector, type OrderType } from "@/components/OrderTypeSelector";
import { ChildOrderForm, type ChildOrderInfo } from "@/components/ChildOrderForm";
import { SomeoneOrderForm, type SomeoneOrderInfo } from "@/components/SomeoneOrderForm";


import comingSoonImage from "@/assets/coming-soon-hq.png";

const menuItems = [
  // Kotas
  { id: 1, name: "Gourmet Kota Tower", price: 45, image: comingSoonImage, category: "Premium" },
  { id: 9, name: "Ultimate Bacon Kota", price: 55, image: comingSoonImage, category: "Premium" },
  { id: 10, name: "Deluxe Kota Special", price: 40, image: comingSoonImage, category: "Main" },
  { id: 11, name: "Triple Stack Kota", price: 60, image: comingSoonImage, category: "Premium" },
  { id: 12, name: "Classic Loaded Kota", price: 35, image: comingSoonImage, category: "Main" },
  
  // Loaded Chips
  { id: 2, name: "Small Loaded Slap Chips", price: 18, image: comingSoonImage, category: "Sides" },
  { id: 5, name: "Medium Loaded Slap Chips", price: 22, image: comingSoonImage, category: "Sides" },
  { id: 6, name: "Large Loaded Slap Chips", price: 28, image: comingSoonImage, category: "Sides" },
  { id: 7, name: "Extra Large Loaded Chips", price: 35, image: comingSoonImage, category: "Sides" },
  { id: 8, name: "Ultimate Loaded Chips", price: 40, image: comingSoonImage, category: "Sides" },
  
  // Cold Drinks
  { id: 3, name: "Ice Cold Coca-Cola", price: 12, image: comingSoonImage, category: "Drinks" },
  { id: 15, name: "Orange Fanta", price: 12, image: comingSoonImage, category: "Drinks" },
  { id: 16, name: "Sprite", price: 12, image: comingSoonImage, category: "Drinks" },
  { id: 17, name: "Creme Soda", price: 12, image: comingSoonImage, category: "Drinks" },
  
  // Vetkoek
  { id: 4, name: "Fresh Golden Vetkoek", price: 15, image: comingSoonImage, category: "Traditional" },
  { id: 13, name: "Crispy Vetkoek Basket", price: 25, image: comingSoonImage, category: "Traditional" },
  { id: 14, name: "Premium Vetkoek Platter", price: 35, image: comingSoonImage, category: "Traditional" },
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
  const [phoneError, setPhoneError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPaymentLoading, setIsPaymentLoading] = useState(false);
  const [deliveryGroupFee, setDeliveryGroupFee] = useState<number | null>(null);
  const [vendorDeliveryAvailable, setVendorDeliveryAvailable] = useState<boolean | null>(null);
  const [vendorDeliveryFee, setVendorDeliveryFee] = useState<number | null>(null);
  const [vendorAcceptsCard, setVendorAcceptsCard] = useState<boolean>(true);
  const [showReceiptDialog, setShowReceiptDialog] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<any>(null);
  const [showDemoDialog, setShowDemoDialog] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card'>('cash');
  const [showPaymentSheet, setShowPaymentSheet] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [orderReference, setOrderReference] = useState<string>("");
  const [showCancelledAnimation, setShowCancelledAnimation] = useState(false);
  const [vendorEFT, setVendorEFT] = useState<VendorEFTDetails | null>(null);
  const [isLoadShedding, setIsLoadShedding] = useState<boolean>(false);
  const [vendorName, setVendorName] = useState<string>('');
  
  // Order type, child order, and someone order state
  const [orderType, setOrderType] = useState<OrderType>('myself');
  const [childInfo, setChildInfo] = useState<ChildOrderInfo>({
    schoolName: '',
    childName: '',
    grade: '',
    className: '',
    teacherName: '',
    collectTime: '',
  });
  const [someoneInfo, setSomeoneInfo] = useState<SomeoneOrderInfo>({
    recipientName: '',
    recipientPhone: '',
    deliveryAddress: '',
  });
  
  // Check if current vendor is demo store
  const isDemo = isDemoVendor(profile?.nearest_shop);

  // Check if the user's preferred vendor offers delivery, get delivery fee, and check card payment setting
  useEffect(() => {
    const checkVendorSettings = async () => {
      if (!profile?.nearest_shop) {
        setVendorDeliveryAvailable(null);
        setVendorDeliveryFee(null);
        setVendorAcceptsCard(true);
        return;
      }

      try {
        // Fetch vendor delivery settings and load shedding status
        const { data: vendorData, error: vendorError } = await supabase
          .from('vendors')
          .select('delivery_available, delivery_fee, is_load_shedding, business_name')
          .eq('id', profile.nearest_shop)
          .maybeSingle();

        if (vendorError) throw vendorError;
        setVendorDeliveryAvailable(vendorData?.delivery_available ?? false);
        setVendorDeliveryFee(vendorData?.delivery_fee ?? null);
        setIsLoadShedding(vendorData?.is_load_shedding ?? false);
        setVendorName(vendorData?.business_name ?? '');

        // Banking details are only served to signed-in customers via a secure lookup
        const { data: eftRows } = await supabase
          .rpc('get_vendor_eft_details' as any, { _vendor_id: profile.nearest_shop });
        const eft = Array.isArray(eftRows) ? (eftRows[0] as any) : (eftRows as any);

        if (eft?.eft_account_number) {
          setVendorEFT({
            bankName: eft.eft_bank_name || '',
            accountName: eft.eft_account_name || '',
            accountNumber: eft.eft_account_number || '',
            branchCode: eft.eft_branch_code || '',
          });
        } else {
          setVendorEFT(null);
        }


        // Fetch vendor card payment setting
        const { data: settingsData, error: settingsError } = await supabase
          .from('vendor_settings')
          .select('accepts_card_payment')
          .eq('vendor_id', profile.nearest_shop)
          .maybeSingle();

        if (settingsError) throw settingsError;
        // Default to true if no settings exist
        setVendorAcceptsCard(settingsData?.accepts_card_payment ?? true);
        
        // If card payment is disabled and current method is card, switch to cash
        if (settingsData?.accepts_card_payment === false && paymentMethod === 'card') {
          setPaymentMethod('cash');
        }
      } catch (error) {
        console.error('Error checking vendor settings:', error);
        setVendorDeliveryAvailable(null);
        setVendorDeliveryFee(null);
        setVendorAcceptsCard(true);
        setIsLoadShedding(false);
      }
    };

    checkVendorSettings();
  }, [profile?.nearest_shop]);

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

  // Calculate delivery fee and final total - use vendor delivery fee if available
  const deliveryFee = customerInfo.deliveryOption === 'delivery' 
    ? (vendorDeliveryFee ?? deliveryGroupFee ?? 0)
    : 0;
  const finalTotal = total + deliveryFee;

  // Check if all required fields are filled
  const isFormValid = customerInfo.name.trim() !== '' && 
                     customerInfo.phone.replace(/\D/g, '').length === 9 &&
                     customerInfo.deliveryOption !== '' &&
                     (customerInfo.deliveryOption !== 'delivery' ||
                      customerInfo.address.trim() !== '') &&
                     // Child order validation
                     (orderType !== 'child' || (
                       childInfo.schoolName.trim() !== '' &&
                       childInfo.childName.trim() !== '' &&
                       childInfo.grade !== ''
                     )) &&
                     // Someone order validation
                     (orderType !== 'someone' || (
                       someoneInfo.recipientName.trim() !== '' &&
                       someoneInfo.recipientPhone.replace(/\D/g, '').length === 9 &&
                       someoneInfo.deliveryAddress.trim() !== ''
                     ));

  // Handle order type change - auto-set delivery and payment method for child orders
  const handleOrderTypeChange = (newType: OrderType) => {
    setOrderType(newType);
    
    if (newType === 'child') {
      // Child orders: force delivery and card payment
      setCustomerInfo(prev => ({ ...prev, deliveryOption: 'delivery' }));
      setPaymentMethod('card');
    } else if (newType === 'someone') {
      // Someone orders: force delivery, keep all payment methods
      setCustomerInfo(prev => ({ ...prev, deliveryOption: 'delivery' }));
    }
  };

  // Redirect to auth if not logged in
  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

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
      navigate("/auth");
      return;
    }

    if (items.length === 0) {
      return;
    }

    // Validate required fields
    if (!customerInfo.name || !customerInfo.phone || !customerInfo.deliveryOption) {
      toast.error("Please fill in your name, phone number and collection/delivery option.");
      return;
    }

    // Validate delivery address if delivery is selected
    if (customerInfo.deliveryOption === 'delivery' && !customerInfo.address) {
      toast.error("Please enter your delivery address.");
      return;
    }

    
    setIsSubmitting(true);
    
    // Handle demo order - skip real submission
    if (isDemo) {
      // Show demo dialog after animation
      setTimeout(() => {
        setShowDemoDialog(true);
        clearCart();
        setCustomerInfo({ 
          name: "", 
          phone: "", 
          deliveryOption: "", 
          address: "", 
          notes: ""
        });
      }, 7000);
      
      setTimeout(() => {
        setIsSubmitting(false);
      }, 10000);
      
      return;
    }
    
    try {
      // Force session refresh to ensure we have a valid token
      const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
      
      let session = refreshData?.session;
      
      // If refresh fails, try getting current session
      if (refreshError || !session) {
        const { data: { session: currentSession }, error: sessionError } = await supabase.auth.getSession();
        session = currentSession;
        
        if (sessionError || !session) {
          console.error('Session error:', sessionError || 'No session');
          navigate("/auth");
          setIsSubmitting(false);
          return;
        }
      }
      
      console.log('Session refreshed, access token length:', session?.access_token?.length);

      // Get or create delivery group if delivery is selected
      let deliveryGroupId = null;
      if (customerInfo.deliveryOption === 'delivery') {
        const { data: groupId, error: groupError } = await supabase
          .rpc('get_or_create_delivery_group');

        if (groupError) {
          console.error('Error getting delivery group:', groupError);
          toast.error("Could not join a delivery group. Please try again.");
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

      // Prepare child order info if ordering for a child
      const childOrderPayload = orderType === 'child' ? {
        school_name: childInfo.schoolName,
        child_name: childInfo.childName,
        grade: childInfo.grade,
        class_name: childInfo.className || null,
        teacher_name: childInfo.teacherName || null,
        collect_time: childInfo.collectTime || null,
      } : null;

      // Prepare someone order info if ordering for someone else
      const someoneOrderPayload = orderType === 'someone' ? {
        recipient_name: someoneInfo.recipientName,
        recipient_phone: someoneInfo.recipientPhone,
        delivery_address: someoneInfo.deliveryAddress,
      } : null;

      // Submit order via secure edge function with server-side validation
      const { data: responseData, error: functionError } = await supabase.functions.invoke('submit-order', {
        body: {
          customer_name: customerInfo.name,
          customer_phone: customerInfo.phone,
          delivery_option: customerInfo.deliveryOption,
          delivery_address: deliveryData?.address || null,
          delivery_group_id: deliveryGroupId,
          special_notes: customerInfo.notes || null,
          order_items: items,
          delivery_coordinates: customerInfo.deliveryOption === 'delivery' ? null : null,
          live_location: false,
          child_order_info: childOrderPayload,
          someone_order_info: someoneOrderPayload,
        },
      });

      // Handle fetch errors
      if (functionError) {
        console.error('Function invocation error:', functionError);
        toast.error(responseData?.error || "Could not place your order. Please try again.");
        setIsSubmitting(false);
        return;
      }

      if (!responseData?.success) {
        console.error('Order submission error:', responseData);
        toast.error(responseData?.error || "Could not place your order. Please try again.");
        setIsSubmitting(false);
        return;
      }

      const orderData = responseData.order;
      const newOrderId = orderData?.id;

      // Note: Push notifications are already sent by the submit-order edge function
      // No need to send them again from the client

      // Prepare order data for receipt
      const orderForReceipt = {
        id: orderData?.id || newOrderId,
        order_number: orderData?.order_number,
        customer_name: customerInfo.name,
        customer_phone: customerInfo.phone,
        delivery_option: customerInfo.deliveryOption,
        delivery_address: customerInfo.address || null,
        special_notes: customerInfo.notes || null,
        order_items: items,
        total_amount: responseData.calculated_total,
        delivery_fee: customerInfo.deliveryOption === 'delivery' ? deliveryFee : 0,
        status: 'pending',
        created_at: new Date().toISOString(),
        child_order_info: childOrderPayload,
        someone_order_info: someoneOrderPayload,
      };

      // Show receipt dialog when "Order Placed" success message appears (7 seconds)
      setTimeout(() => {
        setCompletedOrder(orderForReceipt);
        setShowReceiptDialog(true);
      }, 7000);

      // Reset form and cart
      clearCart();
      setCustomerInfo({ 
        name: "", 
        phone: "", 
        deliveryOption: "", 
        address: "", 
        notes: ""
      });
      setOrderType('myself');
      setChildInfo({
        schoolName: '',
        childName: '',
        grade: '',
        className: '',
        teacherName: '',
        collectTime: '',
      });
      setSomeoneInfo({
        recipientName: '',
        recipientPhone: '',
        deliveryAddress: '',
      });
      
    } catch (error) {
      console.error('Unexpected error:', error);
      toast.error(error instanceof Error ? error.message : "Something went wrong placing your order.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle card payment via Stripe Payment Sheet (in-app, no redirect)
  const handleCardPayment = async () => {
    // Hide cancelled animation when starting new payment
    setShowCancelledAnimation(false);
    
    if (!user) {
      navigate("/auth");
      return;
    }

    if (items.length === 0) return;

    // Validate required fields
    if (!customerInfo.name || !customerInfo.phone || !customerInfo.deliveryOption) {
      return;
    }

    // Validate delivery address if delivery is selected
    if (customerInfo.deliveryOption === 'delivery' && !customerInfo.address) {
      return;
    }

    // Demo store doesn't support real payments
    if (isDemo) {
      setShowDemoDialog(true);
      return;
    }

    setIsPaymentLoading(true);

    try {
      // Generate a unique order reference for EFT payment
      const timestamp = Date.now().toString(36).toUpperCase();
      const random = Math.random().toString(36).substring(2, 6).toUpperCase();
      const reference = `KK-${timestamp}-${random}`;
      
      // Set EFT payment details
      setOrderReference(reference);
      setPaymentAmount(Math.round(finalTotal * 100)); // Convert to cents for display
      setShowPaymentSheet(true);
      setIsPaymentLoading(false);
    } catch (error) {
      console.error('Payment error:', error);
      setIsPaymentLoading(false);
    }
  };

  // Handle successful EFT payment confirmation
  const handlePaymentSuccess = async (paymentProofUrl?: string) => {
    setShowPaymentSheet(false);
    
    // Submit the order to the database with EFT payment method
    try {
      let deliveryGroupId = null;
      if (customerInfo.deliveryOption === 'delivery') {
        const { data: groupId } = await supabase.rpc('get_or_create_delivery_group');
        deliveryGroupId = groupId;
      }

      // Prepare child order info if ordering for a child
      const childOrderPayload = orderType === 'child' ? {
        school_name: childInfo.schoolName,
        child_name: childInfo.childName,
        grade: childInfo.grade,
        class_name: childInfo.className || null,
        teacher_name: childInfo.teacherName || null,
        collect_time: childInfo.collectTime || null,
      } : null;

      // Prepare someone order info if ordering for someone else
      const someoneOrderPayload = orderType === 'someone' ? {
        recipient_name: someoneInfo.recipientName,
        recipient_phone: someoneInfo.recipientPhone,
        delivery_address: someoneInfo.deliveryAddress,
      } : null;

      const { data: responseData, error: functionError } = await supabase.functions.invoke('submit-order', {
        body: {
          customer_name: customerInfo.name,
          customer_phone: customerInfo.phone,
          delivery_option: customerInfo.deliveryOption,
          delivery_address: customerInfo.address || null,
          delivery_group_id: deliveryGroupId,
          special_notes: `${customerInfo.notes || ''}\n[EFT Payment - Ref: ${orderReference}]`.trim(),
          order_items: items,
          payment_method: 'eft',
          payment_proof_url: paymentProofUrl || null,
          child_order_info: childOrderPayload,
          someone_order_info: someoneOrderPayload,
        },
      });

      if (functionError || !responseData?.success) {
        console.error('Order submission error:', functionError || responseData);
        toast.error(responseData?.error || "Payment received but the order could not be saved. Please contact support.");
      }

      const orderData = responseData?.order;
      
      // Prepare order for receipt
      const orderForReceipt = {
        id: orderData?.id,
        order_number: orderData?.order_number,
        customer_name: customerInfo.name,
        customer_phone: customerInfo.phone,
        delivery_option: customerInfo.deliveryOption,
        delivery_address: customerInfo.address || null,
        special_notes: customerInfo.notes || null,
        order_items: items,
        total_amount: responseData?.calculated_total || finalTotal,
        delivery_fee: customerInfo.deliveryOption === 'delivery' ? deliveryFee : 0,
        status: 'pending',
        created_at: new Date().toISOString(),
        child_order_info: childOrderPayload,
        someone_order_info: someoneOrderPayload,
      };

      // Show receipt dialog
      setCompletedOrder(orderForReceipt);
      setShowReceiptDialog(true);

      // Clear cart and form
      clearCart();
      setCustomerInfo({ 
        name: "", 
        phone: "", 
        deliveryOption: "", 
        address: "", 
        notes: ""
      });
      setOrderType('myself');
      setChildInfo({
        schoolName: '',
        childName: '',
        grade: '',
        className: '',
        teacherName: '',
        collectTime: '',
      });
      setSomeoneInfo({
        recipientName: '',
        recipientPhone: '',
        deliveryAddress: '',
      });
    } catch (error) {
      console.error('Error creating order after EFT confirmation:', error);
      // Still clear cart on error
      clearCart();
    }
  };

  // Handle payment cancellation
  const handlePaymentCancel = () => {
    setShowPaymentSheet(false);
    setShowCancelledAnimation(true);
  };


  // Show loading while checking auth
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-kota-green mx-auto mb-4"></div>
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
    <>
    {/* Demo Order Dialog */}
    <Dialog open={showDemoDialog} onOpenChange={setShowDemoDialog}>
      <DialogContent className="max-w-md border-0 overflow-hidden p-0">
        {/* Gradient Header */}
        <div className="bg-gradient-to-r from-kota-green to-kota-green-light p-6 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-white/20 mb-4">
            <FlaskConical className="h-8 w-8 text-white" />
          </div>
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-white">
              Demo Order
            </DialogTitle>
          </DialogHeader>
        </div>
        
        {/* Content */}
        <div className="p-6">
          <DialogDescription className="text-center text-base text-foreground font-medium mb-4">
            {DEMO_ORDER_MESSAGE}
          </DialogDescription>
          <div className="bg-gradient-to-r from-kota-green/10 to-kota-green-light/10 rounded-lg p-4 text-center border border-kota-green-light/20">
            <p className="text-sm text-muted-foreground">
              This demo store allows you to explore the ordering experience without placing a real order.
            </p>
          </div>
          <div className="flex justify-center mt-6">
            <Button 
              onClick={() => setShowDemoDialog(false)} 
              className="bg-gradient-to-r from-kota-green to-kota-green-light hover:from-kota-green/90 hover:to-kota-green-light/90 text-white font-semibold px-8"
            >
              Got it!
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>

    {/* Receipt Dialog */}
    <Dialog open={showReceiptDialog} onOpenChange={setShowReceiptDialog}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-center">Order Receipt</DialogTitle>
        </DialogHeader>
        {completedOrder && (
          <OrderReceipt order={completedOrder} isAdmin={false} showVisible={true} />
        )}
        <div className="flex justify-center mt-4">
          <Button onClick={() => setShowReceiptDialog(false)}>Close</Button>
        </div>
      </DialogContent>
    </Dialog>

    {/* EFT Payment Sheet - Full Screen Overlay */}
    <EFTPaymentSheet
      amount={paymentAmount}
      orderReference={orderReference}
      onSuccess={handlePaymentSuccess}
      onCancel={handlePaymentCancel}
      isOpen={showPaymentSheet}
      vendorEFT={vendorEFT}
    />


    <div className="min-h-screen bg-background pb-32">
      {/* Load Shedding Warning Banner */}
      {isLoadShedding && (
        <div className="bg-emerald-500 text-emerald-950 py-3 px-4">
          <div className="mx-auto max-w-md flex items-center justify-center gap-2 text-center">
            <Zap className="h-5 w-5 flex-shrink-0" />
            <div>
              <p className="font-bold text-sm">Store Currently Not Operating</p>
              <p className="text-xs">
                {vendorName ? `${vendorName} is` : 'This vendor is'} currently not operating due to load shedding.
              </p>
            </div>
            <Zap className="h-5 w-5 flex-shrink-0" />
          </div>
        </div>
      )}

      {/* Mobile App Header */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-md border-b border-border/50">
        <div className="mx-auto max-w-md px-4 h-14 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="h-10 w-10 -ml-2 flex items-center justify-center rounded-full hover:bg-muted active:scale-95 transition"
          >
            <ArrowLeft className="h-6 w-6 text-foreground" />
          </button>
          <div className="flex flex-col items-center">
            <h1 className="text-lg font-bold text-foreground leading-tight">Checkout</h1>
            {vendorName && (
              <span className="text-xs text-muted-foreground truncate max-w-[180px]">{vendorName}</span>
            )}
          </div>
          <div className="w-10" />
        </div>
      </header>

      <main className="mx-auto max-w-md px-4 pt-4 space-y-4">
        {/* Demo badge */}
        {isDemo && (
          <div className="flex items-center justify-center">
            <Badge variant="outline" className="bg-primary/10 border-primary/20 text-primary text-xs px-3 py-1">
              <FlaskConical className="h-3 w-3 mr-1 inline" />
              DEMO STORE
            </Badge>
          </div>
        )}

        {/* Order Type Selector */}
        <OrderTypeSelector
          orderType={orderType}
          onOrderTypeChange={handleOrderTypeChange}
          vendorDeliveryAvailable={vendorDeliveryAvailable}
        />

        {/* Child Order Form */}
        {orderType === 'child' && (
          <ChildOrderForm childInfo={childInfo} onChange={setChildInfo} />
        )}

        {/* Someone Order Form */}
        {orderType === 'someone' && (
          <SomeoneOrderForm someoneInfo={someoneInfo} onChange={setSomeoneInfo} />
        )}

        {/* Delivery Group Status */}
        {customerInfo.deliveryOption === 'delivery' && (
          <DeliveryGroupStatus showForCustomer={true} />
        )}

        {/* Cart Summary */}
        <section className="bg-card rounded-2xl shadow-[0_4px_12px_-4px_hsl(var(--kota-brown)/0.1)] border border-border/50 overflow-hidden">
          <div className="p-4 border-b border-border/50 flex items-center justify-between">
            <h2 className="font-semibold text-foreground">Your Order</h2>
            <span className="text-xs text-muted-foreground">{items.length} {items.length === 1 ? 'item' : 'items'}</span>
          </div>
          <div className="p-4">
            {items.length === 0 ? (
              <div className="text-center py-8">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-3">
                  <ShoppingCart className="h-7 w-7 text-muted-foreground" />
                </div>
                <p className="text-muted-foreground text-sm">Your cart is empty.</p>
                <button
                  type="button"
                  onClick={() => navigate('/menu')}
                  className="mt-3 text-sm font-medium text-primary"
                >
                  Browse menu
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {items.map((item) => (
                  <div key={item.id} className="flex items-center gap-3">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-16 h-16 object-cover rounded-xl flex-shrink-0 bg-muted"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-sm text-foreground truncate">{item.name}</h4>
                      <p className="text-xs text-muted-foreground mt-0.5">R{item.price.toFixed(2)} each</p>
                      <p className="text-sm font-semibold text-foreground mt-1">R{(item.price * item.quantity).toFixed(2)}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="h-8 w-8 p-0 rounded-full border-border/80"
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="w-6 text-center text-sm font-medium">{item.quantity}</span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="h-8 w-8 p-0 rounded-full border-border/80"
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                    <AnimatedDeleteButton onClick={() => removeItem(item.id)} />
                  </div>
                ))}

                <div className="pt-4 border-t border-border/50 space-y-2">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-medium">R{total.toFixed(2)}</span>
                  </div>
                  {customerInfo.deliveryOption === 'delivery' && (
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">Delivery Fee</span>
                      <span className="font-medium">R{deliveryFee.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center pt-2 border-t border-border/50">
                    <span className="font-semibold text-foreground">Total</span>
                    <span className="font-bold text-lg text-kota-green">R{finalTotal.toFixed(2)}</span>
                  </div>
                </div>

                <div className="pt-2 space-y-3">
                  <Label className="text-sm font-medium text-foreground">Payment Method</Label>
                  <div className="flex gap-2 items-center flex-wrap">
                    {orderType !== 'child' && (
                      <Button
                        type="button"
                        variant={paymentMethod === 'cash' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setPaymentMethod('cash')}
                        className={`rounded-full px-4 ${paymentMethod === 'cash' ? 'bg-primary hover:bg-primary/90' : ''}`}
                      >
                        <Banknote className="h-4 w-4 mr-1.5" />
                        Cash
                      </Button>
                    )}
                    {vendorAcceptsCard && (
                      <AnimatedPayButton
                        onClick={() => setPaymentMethod('card')}
                        disabled={false}
                      />
                    )}
                  </div>
                  {orderType === 'child' && (
                    <p className="text-xs text-muted-foreground">
                      School orders require card/EFT payment only.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Customer Details */}
        <section className="bg-card rounded-2xl shadow-[0_4px_12px_-4px_hsl(var(--kota-brown)/0.1)] border border-border/50 overflow-hidden">
          <div className="p-4 border-b border-border/50">
            <h2 className="font-semibold text-foreground">Your Details</h2>
          </div>
          <div className="p-4">
            <form onSubmit={handleSubmitOrder} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-sm font-medium">Your Name *</Label>
                <Input
                  id="name"
                  value={customerInfo.name}
                  onChange={(e) => setCustomerInfo({ ...customerInfo, name: e.target.value })}
                  placeholder="Enter your name"
                  className="min-h-[48px] rounded-xl"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone" className="text-sm font-medium">Phone Number *</Label>
                <div className="relative">
                  <Input
                    id="phone"
                    type="tel"
                    value={customerInfo.phone}
                    onChange={(e) => {
                      let digits = e.target.value.replace(/\D/g, '');
                      if (digits.startsWith('0')) digits = digits.slice(1);
                      digits = digits.slice(0, 9);
                      let formatted = digits;
                      if (digits.length > 2) {
                        formatted = digits.slice(0, 2) + '-' + digits.slice(2);
                      }
                      if (digits.length > 5) {
                        formatted = digits.slice(0, 2) + '-' + digits.slice(2, 5) + '-' + digits.slice(5);
                      }
                      setCustomerInfo({ ...customerInfo, phone: formatted });
                      if (digits.length > 0 && digits.length !== 9) {
                        setPhoneError("Enter 9 digits after +27");
                      } else {
                        setPhoneError("");
                      }
                    }}
                    placeholder="XX-XXX-XXXX"
                    className="min-h-[48px] pl-12 rounded-xl"
                    maxLength={11}
                    required
                  />
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium text-sm">+27</span>
                </div>
                {phoneError && (
                  <p className="text-sm text-destructive mt-1">{phoneError}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="delivery" className="text-sm font-medium">Delivery Option *</Label>
                {orderType === 'child' ? (
                  <>
                    <div className="min-h-[48px] px-3 py-2 border rounded-xl bg-muted/50 text-foreground flex items-center text-sm">
                      Delivery to School
                    </div>
                    <p className="text-xs text-muted-foreground">
                      School orders are delivery only.
                    </p>
                  </>
                ) : orderType === 'someone' ? (
                  <>
                    <div className="min-h-[48px] px-3 py-2 border rounded-xl bg-muted/50 text-foreground flex items-center text-sm">
                      Delivery to Recipient
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Orders for someone else are delivery only.
                    </p>
                  </>
                ) : (
                  <>
                    <Select
                      value={customerInfo.deliveryOption}
                      onValueChange={(value) => setCustomerInfo({ ...customerInfo, deliveryOption: value })}
                    >
                      <SelectTrigger className="min-h-[48px] rounded-xl" id="delivery">
                        <SelectValue placeholder="Choose pickup or delivery" />
                      </SelectTrigger>
                      <SelectContent position="popper" sideOffset={4} className="z-[100]">
                        <SelectItem value="pickup">
                          Pickup - Collect from store
                        </SelectItem>
                        <SelectItem value="delivery" disabled={vendorDeliveryAvailable === false}>
                          {vendorDeliveryAvailable === false 
                            ? "Delivery (Not available)" 
                            : vendorDeliveryFee && vendorDeliveryFee > 0 
                              ? `Delivery (+R${vendorDeliveryFee.toFixed(2)})` 
                              : "Delivery"}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    {vendorDeliveryAvailable === false && (
                      <p className="text-sm text-emerald-600 dark:text-emerald-400">
                        This store doesn't offer delivery. Please select Pickup to continue.
                      </p>
                    )}
                    {customerInfo.deliveryOption === 'pickup' && (
                      <p className="text-sm text-green-600 dark:text-green-400">
                        ✓ You've selected pickup. Your order will be ready for collection at the store.
                      </p>
                    )}
                  </>
                )}
              </div>

              {customerInfo.deliveryOption === "delivery" && (
                <div className="space-y-2">
                  <Label htmlFor="address" className="text-sm font-medium">
                    Delivery Address *
                  </Label>
                  <Textarea
                    id="address"
                    value={customerInfo.address}
                    onChange={(e) => setCustomerInfo({ ...customerInfo, address: e.target.value })}
                    placeholder="Enter your full delivery address"
                    rows={2}
                    className="min-h-[88px] resize-none rounded-xl"
                    required={customerInfo.deliveryOption === "delivery"}
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="notes" className="text-sm font-medium">Special Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  value={customerInfo.notes}
                  onChange={(e) => setCustomerInfo({ ...customerInfo, notes: e.target.value })}
                  placeholder="Any special requests or dietary requirements?"
                  rows={2}
                  className="min-h-[88px] resize-none rounded-xl"
                />
              </div>

              {/* Load Shedding Block */}
              {isLoadShedding && (
                <div className="bg-emerald-100 dark:bg-emerald-900/30 border border-emerald-400 rounded-xl p-4 text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <AlertTriangle className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                      Ordering Temporarily Unavailable
                    </span>
                  </div>
                  <p className="text-sm text-emerald-600 dark:text-emerald-400">
                    {vendorName ? `${vendorName} is` : 'This store is'} currently experiencing load shedding. 
                    Please check back later when power is restored.
                  </p>
                </div>
              )}
            </form>
          </div>
        </section>
      </main>

      {/* Sticky Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-md border-t border-border/50" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 0.75rem)" }}>
        <div className="mx-auto max-w-md px-4 pt-3 pb-3 flex items-center gap-4">
          <div className="flex-1 min-w-0">
            <p className="text-xs text-muted-foreground">Total</p>
            <p className="text-xl font-bold text-kota-green truncate">R{finalTotal.toFixed(2)}</p>
          </div>
          {paymentMethod === 'cash' ? (
            <AnimatedOrderButton
              onClick={() => handleSubmitOrder({ preventDefault: () => {} } as React.FormEvent)}
              disabled={items.length === 0 || isSubmitting || !isFormValid || isLoadShedding}
            />
          ) : showCancelledAnimation ? (
            <CancelledPaymentCard isVisible={true} onRetry={handleCardPayment} />
          ) : (
            <AnimatedCheckoutCard
              onClick={handleCardPayment}
              disabled={items.length === 0 || isPaymentLoading || !isFormValid || isLoadShedding}
              isLoading={isPaymentLoading}
              amount={`R${finalTotal.toFixed(2)}`}
            />
          )}
        </div>
      </div>
    </div>
    </>
  );
};

export default Order;