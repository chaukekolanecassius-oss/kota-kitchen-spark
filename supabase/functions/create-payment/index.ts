import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Helper logging function
const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CREATE-PAYMENT] ${step}${detailsStr}`);
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Function started");

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is not set");
    logStep("Stripe key verified");

    // Create Supabase client
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );

    // Get auth header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header provided");
    logStep("Authorization header found");

    // Authenticate user
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError) throw new Error(`Authentication error: ${userError.message}`);
    const user = userData.user;
    if (!user?.email) throw new Error("User not authenticated or email not available");
    logStep("User authenticated", { userId: user.id, email: user.email });

    // Parse request body
    const body = await req.json();
    const { 
      order_items, 
      delivery_fee = 0,
      customer_name,
      customer_phone,
      delivery_option,
      delivery_address,
      special_notes
    } = body;

    logStep("Request body parsed", { 
      itemCount: order_items?.length, 
      deliveryFee: delivery_fee,
      deliveryOption: delivery_option
    });

    if (!order_items || order_items.length === 0) {
      throw new Error("No order items provided");
    }

    // Calculate total from items (server-side validation)
    const itemsTotal = order_items.reduce((sum: number, item: any) => {
      return sum + (item.price * item.quantity);
    }, 0);
    
    const totalAmount = itemsTotal + delivery_fee;
    logStep("Total calculated", { itemsTotal, deliveryFee: delivery_fee, totalAmount });

    // Initialize Stripe
    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });

    // Check if customer exists in Stripe
    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    let customerId: string | undefined;
    if (customers.data.length > 0) {
      customerId = customers.data[0].id;
      logStep("Existing Stripe customer found", { customerId });
    } else {
      logStep("No existing Stripe customer, will create during checkout");
    }

    // Build line items for Stripe checkout
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [];

    // Add each order item as a line item
    for (const item of order_items) {
      lineItems.push({
        price_data: {
          currency: "zar",
          product_data: {
            name: item.name,
            description: item.category || "Food item",
          },
          unit_amount: Math.round(item.price * 100), // Convert to cents
        },
        quantity: item.quantity,
      });
    }

    // Add delivery fee as separate line item if applicable
    if (delivery_fee > 0) {
      lineItems.push({
        price_data: {
          currency: "zar",
          product_data: {
            name: "Delivery Fee",
            description: "Delivery to your address",
          },
          unit_amount: Math.round(delivery_fee * 100),
        },
        quantity: 1,
      });
    }

    logStep("Line items prepared", { count: lineItems.length });

    // Create metadata for order tracking
    const orderMetadata = {
      user_id: user.id,
      customer_name: customer_name || "",
      customer_phone: customer_phone || "",
      delivery_option: delivery_option || "",
      delivery_address: delivery_address || "",
      special_notes: special_notes || "",
      items_json: JSON.stringify(order_items.map((item: any) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
      }))),
    };

    // Create checkout session
    // Check if request is from mobile app (Median/Capacitor)
    const isMobileApp = body.isMobileApp === true;
    const webOrigin = req.headers.get("origin") || "https://kota-kings.lovable.app";
    
    // For mobile apps, use the app's custom URL scheme to redirect back to the app
    // For web, use the web URL with hash router
    let successUrl: string;
    let cancelUrl: string;
    
    if (isMobileApp) {
      // Use Median's custom URL scheme - this opens the app directly after payment
      // The scheme "kotakingssa://" is registered in Median.co app settings
      successUrl = `kotakingssa://payment-success?session_id={CHECKOUT_SESSION_ID}`;
      cancelUrl = `kotakingssa://order`;
    } else {
      successUrl = `${webOrigin}/#/payment-success?session_id={CHECKOUT_SESSION_ID}`;
      cancelUrl = `${webOrigin}/#/order`;
    }
    
    logStep("Creating session with URLs", { successUrl, cancelUrl, isMobileApp });
    
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      customer_email: customerId ? undefined : user.email,
      line_items: lineItems,
      mode: "payment",
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: orderMetadata,
      payment_intent_data: {
        metadata: orderMetadata,
      },
    });

    logStep("Checkout session created", { sessionId: session.id, url: session.url });

    return new Response(JSON.stringify({ 
      url: session.url,
      session_id: session.id,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in create-payment", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
