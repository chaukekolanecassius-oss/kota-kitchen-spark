import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messageId, replyMessage } = await req.json();

    if (!messageId || !replyMessage) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: messageId, replyMessage' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    
    const supabaseClient = createClient(supabaseUrl, supabaseServiceKey);

    // Fetch the message details
    const { data: message, error: messageError } = await supabaseClient
      .from('contact_messages')
      .select('id, customer_name, customer_email, message, vendor_id')
      .eq('id', messageId)
      .single();

    if (messageError || !message) {
      console.error('Error fetching message:', messageError);
      return new Response(
        JSON.stringify({ error: 'Message not found' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 404 }
      );
    }

    // Fetch vendor details
    const { data: vendor, error: vendorError } = await supabaseClient
      .from('vendors')
      .select('business_name, phone')
      .eq('id', message.vendor_id)
      .single();

    if (vendorError) {
      console.error('Error fetching vendor:', vendorError);
    }

    const vendorName = vendor?.business_name || 'The Store';
    const vendorPhone = vendor?.phone || '';

    console.log('Sending reply notification to:', message.customer_email);

    // Try to find the customer's user profile by email for push notification
    const { data: customerProfile } = await supabaseClient
      .from('profiles')
      .select('user_id')
      .eq('email', message.customer_email)
      .single();

    let pushNotificationSent = false;
    
    if (customerProfile?.user_id) {
      console.log('Found customer user_id:', customerProfile.user_id);
      
      // Send push notification via send-push-notification function
      try {
        const pushResponse = await fetch(`${supabaseUrl}/functions/v1/send-push-notification`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseServiceKey}`,
          },
          body: JSON.stringify({
            userId: customerProfile.user_id,
            title: `📬 ${vendorName} replied to your message`,
            body: replyMessage.length > 100 ? replyMessage.substring(0, 100) + '...' : replyMessage,
          }),
        });

        const pushResult = await pushResponse.json();
        console.log('Push notification result:', pushResult);
        
        if (pushResult.success || pushResult.sent) {
          pushNotificationSent = true;
          console.log('Push notification sent successfully');
        }
      } catch (pushError) {
        console.error('Error sending push notification:', pushError);
      }
    } else {
      console.log('Customer not found as registered user, skipping push notification');
    }

    // Try to send email via Resend (optional - may fail without verified domain)
    let emailSent = false;
    let emailId = null;
    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
    
    if (RESEND_API_KEY) {
      try {
        // Truncate original message for preview
        const originalMessagePreview = message.message.length > 200 
          ? message.message.substring(0, 200) + '...' 
          : message.message;

        const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reply from ${vendorName}</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #f97316, #ea580c); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
    <h1 style="color: white; margin: 0; font-size: 24px;">📬 You have a reply!</h1>
  </div>
  
  <div style="background: #fff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 12px 12px;">
    <p style="font-size: 16px; margin-bottom: 20px;">
      Hi <strong>${message.customer_name}</strong>,
    </p>
    
    <p style="font-size: 16px; margin-bottom: 20px;">
      <strong>${vendorName}</strong> has replied to your message:
    </p>
    
    <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
      <p style="margin: 0; font-size: 15px; color: #374151;">
        <strong>Your original message:</strong><br>
        <span style="color: #6b7280; font-style: italic;">"${originalMessagePreview}"</span>
      </p>
    </div>
    
    <div style="background: #fef3c7; padding: 20px; border-radius: 8px; border-left: 4px solid #f97316; margin-bottom: 20px;">
      <p style="margin: 0; font-size: 15px; color: #374151;">
        <strong>Reply from ${vendorName}:</strong><br>
        ${replyMessage}
      </p>
    </div>
    
    ${vendorPhone ? `
    <p style="font-size: 14px; color: #6b7280; margin-top: 20px;">
      📞 Need to contact us directly? Call: <a href="tel:${vendorPhone}" style="color: #f97316;">${vendorPhone}</a>
    </p>
    ` : ''}
    
    <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
    
    <p style="font-size: 12px; color: #9ca3af; text-align: center; margin: 0;">
      This email was sent because you contacted ${vendorName} through Kota Kings.<br>
      Thank you for being a valued customer! 🍔
    </p>
  </div>
</body>
</html>
        `;

        const emailResponse = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${RESEND_API_KEY}`,
          },
          body: JSON.stringify({
            from: 'Kota Kings <noreply@resend.dev>',
            to: [message.customer_email],
            subject: `📬 ${vendorName} replied to your message`,
            html: emailHtml,
          }),
        });

        if (emailResponse.ok) {
          const emailResult = await emailResponse.json();
          emailId = emailResult.id;
          emailSent = true;
          console.log('Email sent successfully:', emailResult);
        } else {
          const errorData = await emailResponse.text();
          console.log('Email sending skipped (domain not verified):', errorData);
        }
      } catch (emailError) {
        console.log('Email sending failed:', emailError);
      }
    } else {
      console.log('RESEND_API_KEY not configured, skipping email');
    }

    // Success if either push or email was sent
    const success = pushNotificationSent || emailSent;
    
    console.log('Notification summary:', { pushNotificationSent, emailSent, success });

    return new Response(
      JSON.stringify({ 
        success,
        pushNotificationSent,
        emailSent,
        emailId,
        message: pushNotificationSent 
          ? 'Customer notified via push notification' 
          : emailSent 
            ? 'Customer notified via email' 
            : 'Customer is not a registered user with notifications enabled'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error: any) {
    console.error('Error in notify-customer-reply:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
