import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Menu pricing catalog - server-side source of truth (must match client menu IDs)
const MENU_PRICES: Record<number, number> = {
  // Kotas
  1: 45,  // Gourmet Kota Tower
  9: 55,  // Ultimate Bacon Kota
  10: 40, // Deluxe Kota Special
  11: 60, // Triple Stack Kota
  12: 35, // Classic Loaded Kota

  // Loaded Chips
  2: 18,  // Small Loaded Slap Chips
  5: 22,  // Medium Loaded Slap Chips
  6: 28,  // Large Loaded Slap Chips
  7: 35,  // Extra Large Loaded Chips
  8: 40,  // Ultimate Loaded Chips

  // Drinks
  3: 12,  // Ice Cold Coca-Cola
  15: 12, // Orange Fanta
  16: 12, // Sprite
  17: 12, // Creme Soda

  // Vetkoek
  4: 15,  // Fresh Golden Vetkoek
  13: 25, // Crispy Vetkoek Basket
  14: 35, // Premium Vetkoek Platter
};

interface OrderItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
  category: string;
}

interface OrderRequest {
  customer_name: string;
  customer_phone: string;
  delivery_option: 'delivery' | 'pickup' | 'group_delivery';
  delivery_address?: string | null;
  special_notes?: string | null;
  order_items: OrderItem[];
  delivery_group_id?: string | null;
  delivery_coordinates?: any;
  live_location?: boolean;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Missing authorization header');
    }

    // Initialize Supabase client with user's auth
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    const orderRequest: OrderRequest = await req.json();

    // Validation: customer_name (1-100 chars)
    if (!orderRequest.customer_name || orderRequest.customer_name.trim().length === 0) {
      throw new Error('Customer name is required');
    }
    if (orderRequest.customer_name.length > 100) {
      throw new Error('Customer name must be less than 100 characters');
    }

    // Validation: customer_phone (8-20 chars)
    if (!orderRequest.customer_phone || orderRequest.customer_phone.trim().length === 0) {
      throw new Error('Customer phone is required');
    }
    if (orderRequest.customer_phone.length < 8 || orderRequest.customer_phone.length > 20) {
      throw new Error('Customer phone must be between 8 and 20 characters');
    }
    // Basic phone format validation (digits, spaces, +, -, ())
    if (!/^[\d\s\+\-\(\)]+$/.test(orderRequest.customer_phone)) {
      throw new Error('Customer phone contains invalid characters');
    }

    // Validation: delivery_option
    if (!['delivery', 'pickup', 'group_delivery'].includes(orderRequest.delivery_option)) {
      throw new Error('Invalid delivery option');
    }

    // Validation: delivery_address (max 300 chars if provided)
    if (orderRequest.delivery_address && orderRequest.delivery_address.length > 300) {
      throw new Error('Delivery address must be less than 300 characters');
    }

    // Validation: special_notes (max 500 chars if provided)
    if (orderRequest.special_notes && orderRequest.special_notes.length > 500) {
      throw new Error('Special notes must be less than 500 characters');
    }

    // Validation: order_items must exist and be an array
    if (!Array.isArray(orderRequest.order_items) || orderRequest.order_items.length === 0) {
      throw new Error('Order must contain at least one item');
    }

    // Server-side price calculation and validation
    let calculatedTotal = 0;
    const validatedItems = [];

    for (const item of orderRequest.order_items) {
      // Validate item structure
      if (!item.id || !item.quantity || item.quantity <= 0) {
        throw new Error('Invalid order item format');
      }

      // Verify item exists in menu and get server-side price
      const serverPrice = MENU_PRICES[item.id];
      if (serverPrice === undefined) {
        throw new Error(`Invalid menu item ID: ${item.id}`);
      }

      // Calculate subtotal using SERVER price (not client price)
      const itemTotal = serverPrice * item.quantity;
      calculatedTotal += itemTotal;

      // Store validated item with server price
      validatedItems.push({
        ...item,
        price: serverPrice, // Override with server price
      });
    }

    console.log('Order validated. Server-calculated total:', calculatedTotal);

    // Get next order number for today
    const { data: orderNumberData, error: orderNumberError } = await supabase
      .rpc('get_next_order_number');
    
    if (orderNumberError) {
      console.error('Error getting order number:', orderNumberError);
      throw new Error('Failed to generate order number');
    }

    const orderNumber = orderNumberData;
    console.log('Generated order number:', orderNumber);

    // Insert order with server-calculated total and order number
    const { data: orderData, error: insertError } = await supabase
      .from('orders')
      .insert({
        user_id: user.id,
        customer_name: orderRequest.customer_name.trim(),
        customer_phone: orderRequest.customer_phone.trim(),
        delivery_option: orderRequest.delivery_option,
        delivery_address: orderRequest.delivery_address?.trim() || null,
        delivery_group_id: orderRequest.delivery_group_id || null,
        special_notes: orderRequest.special_notes?.trim() || null,
        order_items: validatedItems,
        total_amount: calculatedTotal, // Server-calculated price
        order_number: orderNumber, // Daily-resetting sequential number
      })
      .select()
      .single();

    if (insertError) {
      console.error('Database error:', insertError);
      throw new Error(`Failed to create order: ${insertError.message}`);
    }

    console.log('Order created successfully:', orderData.id);

    // Send notifications (fire and forget - don't block order completion)
    Promise.allSettled([
      // Notify customer
      supabase.functions.invoke('send-push-notification', {
        body: {
          userId: user.id,
          title: 'Order Placed Successfully! 🎉',
          body: `Your order of R${calculatedTotal.toFixed(2)} has been received. We'll notify you when it's ready!`,
          url: '/orders'
        }
      }).then(response => {
        if (response.error) {
          console.error('Error notifying customer:', response.error);
        } else {
          console.log('Customer notification sent successfully');
        }
      }),
      
      // Notify admins
      supabase.functions.invoke('notify-admins-new-order', {
        body: {
          customerName: orderRequest.customer_name,
          orderTotal: calculatedTotal
        }
      }).then(response => {
        if (response.error) {
          console.error('Error notifying admins:', response.error);
        } else {
          console.log('Admin notification sent successfully');
        }
      })
    ]).catch(error => {
      console.error('Failed to send notifications:', error);
    });

    return new Response(
      JSON.stringify({ 
        success: true, 
        order: orderData,
        calculated_total: calculatedTotal 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    );

  } catch (error) {
    console.error('Error in submit-order:', error);
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Internal server error',
        success: false 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400
      }
    );
  }
});