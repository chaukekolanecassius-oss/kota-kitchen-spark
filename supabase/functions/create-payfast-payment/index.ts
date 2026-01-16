import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { crypto } from "https://deno.land/std@0.190.0/crypto/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : "";
  console.log(`[CREATE-PAYFAST-PAYMENT] ${step}${detailsStr}`);
};

// Generate MD5 hash
async function generateMD5(data: string): Promise<string> {
  const encoder = new TextEncoder();
  const dataBytes = encoder.encode(data);
  const hashBuffer = await crypto.subtle.digest("MD5", dataBytes);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Generate PayFast signature
async function generateSignature(data: Record<string, string>, passphrase?: string): Promise<string> {
  // Create parameter string (URL encoded, alphabetically sorted by key)
  const sortedKeys = Object.keys(data).sort();
  const paramString = sortedKeys
    .filter(key => data[key] !== '' && data[key] !== undefined && data[key] !== null)
    .map(key => `${key}=${encodeURIComponent(data[key]).replace(/%20/g, '+')}`)
    .join('&');
  
  // Add passphrase if provided
  const stringToHash = passphrase 
    ? `${paramString}&passphrase=${encodeURIComponent(passphrase)}`
    : paramString;
  
  logStep("Generating signature", { paramString: paramString.substring(0, 100) + "..." });
  
  return await generateMD5(stringToHash);
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Function started");

    const merchantId = Deno.env.get("PAYFAST_MERCHANT_ID");
    const merchantKey = Deno.env.get("PAYFAST_MERCHANT_KEY");
    const passphrase = Deno.env.get("PAYFAST_PASSPHRASE"); // Optional

    if (!merchantId || !merchantKey) {
      throw new Error("PayFast credentials not configured");
    }
    logStep("PayFast credentials verified");

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header provided");
    logStep("Authorization header found");

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError) throw new Error(`Authentication error: ${userError.message}`);
    const user = userData.user;
    if (!user?.email) throw new Error("User not authenticated or email not available");
    logStep("User authenticated", { userId: user.id, email: user.email });

    const body = await req.json();
    const { 
      order_items, 
      delivery_fee = 0,
      customer_name,
      customer_phone,
      delivery_option,
      delivery_address,
      special_notes,
      delivery_group_id,
      return_url,
      cancel_url,
      notify_url,
    } = body;

    logStep("Request body parsed", { 
      itemCount: order_items?.length, 
      deliveryFee: delivery_fee,
      deliveryOption: delivery_option
    });

    if (!order_items || order_items.length === 0) {
      throw new Error("No order items provided");
    }

    // Calculate total from items
    const itemsTotal = order_items.reduce((sum: number, item: any) => {
      return sum + (item.price * item.quantity);
    }, 0);
    
    const totalAmount = itemsTotal + delivery_fee;
    logStep("Total calculated", { itemsTotal, deliveryFee: delivery_fee, totalAmount });

    // Generate a unique payment ID for tracking
    const paymentId = crypto.randomUUID();
    
    // Create order description
    const itemNames = order_items.map((item: any) => `${item.quantity}x ${item.name}`).join(', ');
    const itemDescription = itemNames.length > 100 ? itemNames.substring(0, 97) + '...' : itemNames;

    // Store pending order data for later retrieval
    const orderData = {
      user_id: user.id,
      customer_name,
      customer_phone,
      delivery_option,
      delivery_address,
      delivery_group_id,
      special_notes,
      order_items,
      delivery_fee,
      total_amount: totalAmount,
      payment_id: paymentId,
    };

    // Store in Supabase temporarily (will be processed on payment success)
    const { error: insertError } = await supabaseClient
      .from('pending_payments')
      .insert({
        id: paymentId,
        user_id: user.id,
        order_data: orderData,
        amount: totalAmount,
        status: 'pending',
        created_at: new Date().toISOString(),
      });

    if (insertError) {
      logStep("Error storing pending payment", { error: insertError.message });
      // Continue anyway - we'll handle this on the return
    } else {
      logStep("Pending payment stored", { paymentId });
    }

    // Build PayFast payment data
    // Split customer name into first and last name
    const nameParts = customer_name.trim().split(' ');
    const firstName = nameParts[0] || 'Customer';
    const lastName = nameParts.slice(1).join(' ') || 'User';

    const paymentData: Record<string, string> = {
      // Merchant details
      merchant_id: merchantId,
      merchant_key: merchantKey,
      
      // Customer details
      name_first: firstName,
      name_last: lastName,
      email_address: user.email,
      cell_number: customer_phone?.replace(/\D/g, '') || '',
      
      // Transaction details
      m_payment_id: paymentId,
      amount: totalAmount.toFixed(2),
      item_name: `Kota Kings Order`,
      item_description: itemDescription,
      
      // URLs
      return_url: return_url || `${req.headers.get("origin")}/payment-success?payment_id=${paymentId}`,
      cancel_url: cancel_url || `${req.headers.get("origin")}/payment-cancelled?payment_id=${paymentId}`,
      notify_url: notify_url || `${Deno.env.get("SUPABASE_URL")}/functions/v1/payfast-webhook`,
      
      // Custom data
      custom_str1: user.id,
      custom_str2: delivery_option,
      custom_str3: paymentId,
    };

    // Remove empty values before signing
    Object.keys(paymentData).forEach(key => {
      if (paymentData[key] === '' || paymentData[key] === undefined) {
        delete paymentData[key];
      }
    });

    // Generate signature
    const signature = await generateSignature(paymentData, passphrase);
    paymentData.signature = signature;

    logStep("Payment data prepared", { 
      paymentId,
      amount: totalAmount,
      signature: signature.substring(0, 10) + "..."
    });

    // Build the redirect URL
    // Use sandbox for testing, live for production
    const isProduction = Deno.env.get("PAYFAST_ENV") === "production";
    const payfastUrl = isProduction 
      ? "https://www.payfast.co.za/eng/process"
      : "https://sandbox.payfast.co.za/eng/process";

    // Create form data for POST redirect
    const formFields = Object.entries(paymentData)
      .map(([key, value]) => `<input type="hidden" name="${key}" value="${value}" />`)
      .join('\n');

    const redirectHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Redirecting to PayFast...</title>
        <style>
          body { 
            font-family: system-ui, sans-serif; 
            display: flex; 
            align-items: center; 
            justify-content: center; 
            min-height: 100vh;
            margin: 0;
            background: linear-gradient(135deg, #e85d04, #f7b32b);
          }
          .loader { 
            text-align: center; 
            color: white;
          }
          .spinner {
            width: 50px;
            height: 50px;
            border: 4px solid rgba(255,255,255,0.3);
            border-top-color: white;
            border-radius: 50%;
            animation: spin 1s linear infinite;
            margin: 0 auto 20px;
          }
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        </style>
      </head>
      <body>
        <div class="loader">
          <div class="spinner"></div>
          <p>Redirecting to PayFast...</p>
        </div>
        <form id="payfast-form" action="${payfastUrl}" method="POST">
          ${formFields}
        </form>
        <script>document.getElementById('payfast-form').submit();</script>
      </body>
      </html>
    `;

    return new Response(JSON.stringify({ 
      paymentId,
      amount: totalAmount,
      redirectUrl: payfastUrl,
      formData: paymentData,
      redirectHtml,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
