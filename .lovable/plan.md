
# Add "Order for Someone" Option

This adds a third order type so users can order on behalf of another person by providing the recipient's name, phone number, and delivery address.

## What Changes

### 1. Order Type Selector (3 columns)

The current two-option selector ("For Myself" / "For Child") becomes a 3-column grid:
- **For Myself** (user icon) -- default, all options available
- **For Someone** (users icon) -- collects recipient details, all payment/delivery options available
- **For Child** (graduation cap icon) -- existing school order flow

### 2. New "Someone Order" Form

When "For Someone" is selected, a card appears asking for:
- **Recipient Name** (required, max 100 chars)
- **Recipient Phone** (required, validated like the main phone field)
- **Delivery Address** (required, max 300 chars) -- delivery is forced since you're sending to someone else

Like the child order, selecting "For Someone" will auto-set delivery option to "delivery" (no pickup -- you can't pick up for someone else). All payment methods remain available.

### 3. Database

Add a `someone_order_info` JSONB column to the `orders` table (nullable), storing:
```json
{
  "recipient_name": "Jane Doe",
  "recipient_phone": "0712345678",
  "delivery_address": "123 Main St, Johannesburg"
}
```

### 4. Backend Validation

Update the `submit-order` edge function to validate `someone_order_info` fields (name max 100 chars, phone format, address max 300 chars) and include it in the order insert.

### 5. Receipt

Add a "Recipient Details" section on the receipt showing the recipient's name, phone, and address when `someone_order_info` is present.

## Files to Change

- **Database migration** -- add `someone_order_info` JSONB column
- **`src/components/OrderTypeSelector.tsx`** -- add third option, change grid to 3 columns
- **New: `src/components/SomeoneOrderForm.tsx`** -- recipient details form
- **`src/pages/Order.tsx`** -- add state, validation, conditional logic for "someone" type
- **`supabase/functions/submit-order/index.ts`** -- validate and store someone_order_info
- **`src/components/OrderReceipt.tsx`** -- display recipient details section

## Key Behavior

- "For Someone" forces delivery (no pickup) but allows both cash and card payment
- "For Child" keeps existing behavior (delivery + card only)
- "For Myself" keeps all options
- Switching between types resets the relevant form but retains the main customer info
