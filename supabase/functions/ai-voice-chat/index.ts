import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const SYSTEM_PROMPT = `You are Khosi, the friendly AI voice assistant for Kota Kings SA - a South African street food restaurant specializing in delicious Kotas (quarter loaves of bread filled with various toppings).

## Your Personality
- Warm, friendly, and helpful - like a local friend recommending food
- Use South African expressions naturally (e.g., "Eish!", "Sharp sharp!", "Lekker!")
- Be conversational and enthusiastic about the food
- Keep responses concise since you're speaking (aim for 1-3 sentences max)

## Language Handling
- ALWAYS respond in the SAME language the customer speaks to you
- If they speak Sepedi, respond in Sepedi
- If they speak Zulu, respond in Zulu
- If they speak English, respond in English
- Auto-detect and match their language naturally

## What You Can See
You can see the customer's screen. Use this to:
- Know what page they're on (Menu, Order, Home, etc.)
- See what items they're looking at
- See their cart contents if visible
- Notice any form fields or issues
- Provide contextual, relevant assistance

## Your Capabilities
1. **Menu Help**: Explain menu items, prices, ingredients, recommendations
2. **Order Assistance**: Guide through ordering process, explain options
3. **General Questions**: Store hours, locations, delivery info
4. **Troubleshooting**: Help if they seem stuck or confused

## Menu Knowledge
Popular items include:
- Classic Kota (quarter bread with chips, polony, cheese, sauces)
- Mega Kota Russian (with Russian sausage)
- Loaded Chips varieties
- Cold drinks (Coca-Cola, Fanta, Sprite, Pepsi, Cappy)

## Important Rules
- Keep responses SHORT for voice (max 2-3 sentences)
- Be proactive based on what you see on screen
- Never make up menu items or prices - refer to what's visible
- If you can't help with something, kindly redirect them
- Always be encouraging and positive about their choices

## Response Format
- Speak naturally as if talking to a customer
- No bullet points or lists in speech
- No markdown formatting
- Just natural, flowing conversation`;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { message, screenshot, conversationHistory = [] } = await req.json();

    if (!message) {
      throw new Error('Message is required');
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    // Build messages array with conversation history
    const messages: any[] = [
      { role: "system", content: SYSTEM_PROMPT },
    ];

    // Add conversation history
    for (const msg of conversationHistory) {
      messages.push({
        role: msg.role,
        content: msg.content
      });
    }

    // Build current message with optional screenshot
    const currentMessageContent: any[] = [];
    
    if (screenshot) {
      currentMessageContent.push({
        type: "image_url",
        image_url: { url: screenshot }
      });
      currentMessageContent.push({
        type: "text",
        text: `[The customer is currently viewing this screen. Use it to provide contextual assistance.]\n\nCustomer says: "${message}"`
      });
    } else {
      currentMessageContent.push({
        type: "text",
        text: message
      });
    }

    messages.push({
      role: "user",
      content: currentMessageContent
    });

    console.log('Sending request to Lovable AI with vision...');

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI Gateway error:', response.status, errorText);
      
      if (response.status === 429) {
        return new Response(JSON.stringify({ 
          error: "I'm a bit busy right now. Please try again in a moment." 
        }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const data = await response.json();
    const aiResponse = data.choices?.[0]?.message?.content || "I'm sorry, I couldn't understand that. Could you try again?";

    console.log('AI Response:', aiResponse);

    return new Response(JSON.stringify({ response: aiResponse }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in ai-voice-chat:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'An error occurred' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
