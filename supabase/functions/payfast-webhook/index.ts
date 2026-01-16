import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : "";
  console.log(`[PAYFAST-WEBHOOK] ${step}${detailsStr}`);
};

// PayFast IP addresses for verification
const PAYFAST_IPS = [
  '197.97.145.144',
  '197.97.145.145',
  '197.97.145.146',
  '197.97.145.147',
  '41.74.179.194',
  '41.74.179.195',
  '41.74.179.196',
  '41.74.179.197',
];

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Webhook received");

    // Get the form data from POST
    const formData = await req.formData();
    const data: Record<string, string> = {};
    formData.forEach((value, key) => {
      data[key] = value.toString();
    });

    logStep("Webhook data", { 
      payment_id: data.m_payment_id,
      payment_status: data.payment_status,
      amount: data.amount_gross,
    });

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const paymentId = data.m_payment_id;
    const paymentStatus = data.payment_status;
    const amountGross = parseFloat(data.amount_gross || "0");
    const userId = data.custom_str1;

    // Check if payment was successful
    if (paymentStatus !== "COMPLETE") {
      logStep("Payment not complete", { paymentStatus });
      
      // Update pending payment status
      await supabaseClient
        .from('pending_payments')
        .update({ status: paymentStatus.toLowerCase() })
        .eq('id', paymentId);
      
      return new Response("OK", { status: 200 });
    }

    // Get the pending payment data
    const { data: pendingPayment, error: fetchError } = await supabaseClient
      .from('pending_payments')
      .select('*')
      .eq('id', paymentId)
      .single();

    if (fetchError || !pendingPayment) {
      logStep("Pending payment not found", { paymentId, error: fetchError?.message });
      return new Response("Payment not found", { status: 404 });
    }

    // Verify amount matches
    if (Math.abs(pendingPayment.amount - amountGross) > 0.01) {
      logStep("Amount mismatch", { expected: pendingPayment.amount, received: amountGross });
      return new Response("Amount mismatch", { status: 400 });
    }

    const orderData = pendingPayment.order_data;

    // Get next order number
    const { data: orderNumber } = await supabaseClient.rpc('get_next_order_number');

    // Get vendor ID from user profile
    const { data: profileData } = await supabaseClient
      .from('profiles')
      .select('nearest_shop')
      .eq('user_id', orderData.user_id)
      .single();

    const vendorId = profileData?.nearest_shop || null;

    // Create the order
    const { data: newOrder, error: orderError } = await supabaseClient
      .from('orders')
      .insert({
        user_id: orderData.user_id,
        customer_name: orderData.customer_name,
        customer_phone: orderData.customer_phone,
        delivery_option: orderData.delivery_option,
        delivery_address: orderData.delivery_address,
        delivery_group_id: orderData.delivery_group_id,
        special_notes: orderData.special_notes,
        order_items: orderData.order_items,
        total_amount: orderData.total_amount,
        delivery_fee: orderData.delivery_fee,
        order_number: orderNumber,
        vendor_id: vendorId,
        status: 'confirmed',
      })
      .select()
      .single();

    if (orderError) {
      logStep("Error creating order", { error: orderError.message });
      return new Response("Error creating order", { status: 500 });
    }

    logStep("Order created successfully", { orderId: newOrder.id, orderNumber });

    // Update pending payment status
    await supabaseClient
      .from('pending_payments')
      .update({ 
        status: 'completed',
        order_id: newOrder.id,
      })
      .eq('id', paymentId);

    // Send notifications (async, don't wait)
    supabaseClient.functions.invoke('notify-admins-new-order', {
      body: { order: newOrder }
    }).catch(err => logStep("Notification error", { error: err.message }));

    return new Response("OK", { status: 200 });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message: errorMessage });
    return new Response(errorMessage, { status: 500 });
  }
});
