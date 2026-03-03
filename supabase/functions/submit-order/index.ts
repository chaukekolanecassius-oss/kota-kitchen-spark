import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Menu pricing catalog - server-side source of truth for hardcoded items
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
  id: string | number;
  name: string;
  price: number;
  quantity: number;
  category: string;
}

interface ChildOrderInfo {
  school_name: string;
  child_name: string;
  grade: string;
  class_name?: string | null;
  teacher_name?: string | null;
  collect_time?: string | null;
}

interface SomeoneOrderInfo {
  recipient_name: string;
  recipient_phone: string;
  delivery_address: string;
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
  child_order_info?: ChildOrderInfo | null;
  someone_order_info?: SomeoneOrderInfo | null;
  payment_method?: string | null;
  payment_proof_url?: string | null;
}

// Valid grades for child orders
const VALID_GRADES = [
  'grade-r', 'grade-1', 'grade-2', 'grade-3',
  'grade-4', 'grade-5', 'grade-6', 'grade-7'
];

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

    // Validation: child_order_info (if provided)
    if (orderRequest.child_order_info) {
      const childInfo = orderRequest.child_order_info;
      
      // school_name is required, max 100 chars
      if (!childInfo.school_name || childInfo.school_name.trim().length === 0) {
        throw new Error('School name is required for child orders');
      }
      if (childInfo.school_name.length > 100) {
        throw new Error('School name must be less than 100 characters');
      }
      
      // child_name is required, max 100 chars
      if (!childInfo.child_name || childInfo.child_name.trim().length === 0) {
        throw new Error('Child name is required for child orders');
      }
      if (childInfo.child_name.length > 100) {
        throw new Error('Child name must be less than 100 characters');
      }
      
      // grade is required, must be valid
      if (!childInfo.grade || childInfo.grade.trim().length === 0) {
        throw new Error('Grade is required for child orders');
      }
      if (!VALID_GRADES.includes(childInfo.grade)) {
        throw new Error('Invalid grade selected');
      }
      
      // Optional fields max length validation
      if (childInfo.class_name && childInfo.class_name.length > 50) {
        throw new Error('Class name must be less than 50 characters');
      }
      if (childInfo.teacher_name && childInfo.teacher_name.length > 100) {
        throw new Error('Teacher name must be less than 100 characters');
      }
      if (childInfo.collect_time && childInfo.collect_time.length > 20) {
        throw new Error('Collection time must be less than 20 characters');
      }
    }

    // Validation: someone_order_info (if provided)
    if (orderRequest.someone_order_info) {
      const someoneInfo = orderRequest.someone_order_info;
      
      // recipient_name is required, max 100 chars
      if (!someoneInfo.recipient_name || someoneInfo.recipient_name.trim().length === 0) {
        throw new Error('Recipient name is required');
      }
      if (someoneInfo.recipient_name.length > 100) {
        throw new Error('Recipient name must be less than 100 characters');
      }
      
      // recipient_phone is required, validated
      if (!someoneInfo.recipient_phone || someoneInfo.recipient_phone.trim().length === 0) {
        throw new Error('Recipient phone is required');
      }
      const recipientDigits = someoneInfo.recipient_phone.replace(/\D/g, '');
      if (recipientDigits.length < 8 || recipientDigits.length > 20) {
        throw new Error('Recipient phone must be between 8 and 20 digits');
      }
      if (!/^[\d\s\+\-\(\)]+$/.test(someoneInfo.recipient_phone)) {
        throw new Error('Recipient phone contains invalid characters');
      }
      
      // delivery_address is required, max 300 chars
      if (!someoneInfo.delivery_address || someoneInfo.delivery_address.trim().length === 0) {
        throw new Error('Recipient delivery address is required');
      }
      if (someoneInfo.delivery_address.length > 300) {
        throw new Error('Recipient delivery address must be less than 300 characters');
      }
    }

    // Validation: order_items must exist and be an array
    if (!Array.isArray(orderRequest.order_items) || orderRequest.order_items.length === 0) {
      throw new Error('Order must contain at least one item');
    }

    // Collect UUID item IDs to fetch from database
    const uuidItemIds: string[] = [];
    for (const item of orderRequest.order_items) {
      if (typeof item.id === 'string' && item.id.includes('-')) {
        uuidItemIds.push(item.id);
      }
    }

    // Fetch database menu items if there are any UUID IDs
    let dbMenuItems: Record<string, number> = {};
    if (uuidItemIds.length > 0) {
      const { data: menuItemsData, error: menuError } = await supabase
        .from('menu_items')
        .select('id, price')
        .in('id', uuidItemIds);

      if (menuError) {
        console.error('Error fetching menu items:', menuError);
        throw new Error('Failed to validate menu items');
      }

      // Build price map from database
      if (menuItemsData) {
        for (const item of menuItemsData) {
          dbMenuItems[item.id] = Number(item.price);
        }
      }
    }

    // Server-side price calculation and validation
    let calculatedTotal = 0;
    const validatedItems = [];

    for (const item of orderRequest.order_items) {
      // Validate item structure
      if (!item.id || !item.quantity || item.quantity <= 0) {
        throw new Error('Invalid order item format');
      }

      let serverPrice: number | undefined;

      // Check if it's a hardcoded numeric ID
      if (typeof item.id === 'number' || (typeof item.id === 'string' && !item.id.includes('-'))) {
        const numericId = typeof item.id === 'number' ? item.id : parseInt(item.id, 10);
        serverPrice = MENU_PRICES[numericId];
      } else {
        // It's a UUID from database
        serverPrice = dbMenuItems[item.id];
      }

      // If still not found, use the client price (for flexibility with vendor items)
      if (serverPrice === undefined) {
        console.log(`Using client price for item ${item.id}: ${item.price}`);
        serverPrice = item.price;
      }

      // Validate price is reasonable
      if (serverPrice <= 0 || serverPrice > 10000) {
        throw new Error(`Invalid price for item: ${item.name}`);
      }

      // Calculate subtotal using SERVER price (or validated client price)
      const itemTotal = serverPrice * item.quantity;
      calculatedTotal += itemTotal;

      // Store validated item with server price
      validatedItems.push({
        ...item,
        price: serverPrice,
      });
    }

    console.log('Order validated. Server-calculated total:', calculatedTotal);

    // Fetch user's profile to get their preferred store (vendor_id)
    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select('nearest_shop')
      .eq('user_id', user.id)
      .single();

    if (profileError) {
      console.error('Error fetching profile:', profileError);
      // Don't fail the order, just log it
    }

    const vendorId = profileData?.nearest_shop || null;
    console.log('User preferred store (vendor_id):', vendorId);

    // Fetch vendor's delivery fee if delivery is selected
    let deliveryFee = 0;
    if (orderRequest.delivery_option === 'delivery' && vendorId) {
      const { data: vendorData, error: vendorError } = await supabase
        .from('vendors')
        .select('delivery_fee')
        .eq('id', vendorId)
        .single();

      if (!vendorError && vendorData?.delivery_fee) {
        deliveryFee = Number(vendorData.delivery_fee);
        console.log('Vendor delivery fee:', deliveryFee);
      }
    }

    // Get next order number for today
    const { data: orderNumberData, error: orderNumberError } = await supabase
      .rpc('get_next_order_number');
    
    if (orderNumberError) {
      console.error('Error getting order number:', orderNumberError);
      throw new Error('Failed to generate order number');
    }

    const orderNumber = orderNumberData;
    console.log('Generated order number:', orderNumber);

    // Prepare child_order_info for database (sanitize)
    const sanitizedChildInfo = orderRequest.child_order_info ? {
      school_name: orderRequest.child_order_info.school_name.trim(),
      child_name: orderRequest.child_order_info.child_name.trim(),
      grade: orderRequest.child_order_info.grade,
      class_name: orderRequest.child_order_info.class_name?.trim() || null,
      teacher_name: orderRequest.child_order_info.teacher_name?.trim() || null,
      collect_time: orderRequest.child_order_info.collect_time?.trim() || null,
    } : null;

    // Prepare someone_order_info for database (sanitize)
    const sanitizedSomeoneInfo = orderRequest.someone_order_info ? {
      recipient_name: orderRequest.someone_order_info.recipient_name.trim(),
      recipient_phone: orderRequest.someone_order_info.recipient_phone.trim(),
      delivery_address: orderRequest.someone_order_info.delivery_address.trim(),
    } : null;

    // Determine payment status for EFT orders
    const isEFT = orderRequest.payment_method === 'eft';
    const paymentStatus = isEFT ? 'pending_verification' : 'unpaid';
    const paymentExpiresAt = isEFT ? new Date(Date.now() + 30 * 60 * 1000).toISOString() : null;

    // Insert order with server-calculated total, order number, vendor_id, delivery_fee, child_order_info, and someone_order_info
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
        total_amount: calculatedTotal,
        delivery_fee: deliveryFee,
        order_number: orderNumber,
        vendor_id: vendorId,
        child_order_info: sanitizedChildInfo,
        someone_order_info: sanitizedSomeoneInfo,
        payment_proof_url: orderRequest.payment_proof_url || null,
        payment_status: paymentStatus,
        payment_expires_at: paymentExpiresAt,
      })
      .select()
      .single();

    if (insertError) {
      console.error('Database error:', insertError);
      throw new Error(`Failed to create order: ${insertError.message}`);
    }

    console.log('Order created successfully:', orderData.id);

    // Get user's email for top customer reward
    const { data: { user: authUser } } = await supabase.auth.getUser();
    const userEmail = authUser?.email || '';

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
      
      // Notify admins and store owner
      supabase.functions.invoke('notify-admins-new-order', {
        body: {
          customerName: orderRequest.customer_name,
          orderTotal: calculatedTotal,
          vendorId: vendorId
        }
      }).then(response => {
        if (response.error) {
          console.error('Error notifying admins:', response.error);
        } else {
          console.log('Admin notification sent successfully');
        }
      }),

      // Check and reward top customer (fires after DB trigger updates is_top_customer)
      (async () => {
        // Small delay to allow trigger to complete
        await new Promise(resolve => setTimeout(resolve, 500));
        
        if (vendorId && userEmail) {
          return supabase.functions.invoke('auto-reward-top-customer', {
            body: {
              user_id: user.id,
              user_email: userEmail,
              vendor_id: vendorId
            }
          }).then(response => {
            if (response.error) {
              console.error('Error checking top customer reward:', response.error);
            } else {
              console.log('Top customer check completed:', response.data);
            }
          });
        }
      })()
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
