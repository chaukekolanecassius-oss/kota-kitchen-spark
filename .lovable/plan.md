

# Secure EFT Payment System

This plan adds three security layers to the EFT payment flow: proof of payment upload, admin verification, and a time-limited payment window.

## Overview

Currently, users just tick a checkbox saying "I paid" and the order goes through immediately. The new flow:

1. User sees bank details and a **30-minute countdown timer**
2. User **uploads proof of payment** (screenshot/PDF from their banking app)
3. User confirms and the order is created with status `pending_payment`
4. An **admin reviews** the proof of payment and either approves or rejects it
5. If the timer expires without upload, the order is auto-cancelled

```text
Customer Flow:
  Bank details shown → 30min timer starts → Upload POP → Order created (pending_payment)

Admin Flow:
  See pending_payment orders → View uploaded POP → Approve or Reject
```

## Changes Required

### 1. Database

**New storage bucket**: `payment-proofs` (private) with RLS policies so users can upload their own files and admins can view all.

**Migration**: Add columns to `orders` table:
- `payment_proof_url` (text, nullable) -- URL to uploaded proof of payment
- `payment_status` (text, default 'unpaid') -- Values: `unpaid`, `pending_verification`, `verified`, `rejected`
- `payment_expires_at` (timestamptz, nullable) -- When the 30-min window expires

### 2. EFT Payment Sheet Updates (`EFTPaymentSheet.tsx`)

- Add a **countdown timer** (30 minutes) displayed prominently at the top
- Replace the simple checkbox with a **file upload area** (camera/gallery for mobile, file picker for desktop)
- Upload goes to `payment-proofs` storage bucket
- "Place Order" button only enabled when a file has been uploaded
- If timer reaches zero, show "Payment window expired" and auto-cancel

### 3. Order Page Updates (`Order.tsx`)

- When submitting via EFT, include `payment_proof_url`, set `payment_status` to `pending_verification`, and set `payment_expires_at` to `now() + 30 minutes`
- Update the `submit-order` edge function to accept and store these new fields

### 4. Admin Orders Management (`OrdersManagement.tsx`)

- Add a **"Pending Payments"** filter/tab to see orders with `payment_status = 'pending_verification'`
- For each pending order, show:
  - A button to **view the uploaded proof of payment** (opens image/PDF in a dialog)
  - **Approve** button → sets `payment_status` to `verified` and `status` to `confirmed`
  - **Reject** button → sets `payment_status` to `rejected` and `status` to `cancelled`
- Highlight pending payment orders with a distinct badge

### 5. Edge Function: Auto-Expire Payments

Create a small database function or edge function (`expire-pending-payments`) that can be called periodically to cancel orders where `payment_expires_at < now()` and `payment_status = 'pending_verification'`. This can be triggered via a cron-like approach or checked on page load.

### 6. Receipt Updates (`OrderReceipt.tsx`)

- Show payment verification status on the receipt (Pending Verification / Verified / Rejected)

## Files to Change

- **Database migration** -- add `payment_proof_url`, `payment_status`, `payment_expires_at` columns; create `payment-proofs` storage bucket with RLS
- **`src/components/EFTPaymentSheet.tsx`** -- countdown timer, file upload UI, validation
- **`src/pages/Order.tsx`** -- pass new fields to submit-order
- **`supabase/functions/submit-order/index.ts`** -- accept and store new payment fields
- **`src/pages/OrdersManagement.tsx`** -- admin payment verification UI
- **`src/components/OrderReceipt.tsx`** -- display payment status
- **New: `supabase/functions/expire-pending-payments/index.ts`** -- auto-cancel expired orders

## Key Behaviors

- 30-minute timer starts when the EFT payment sheet opens
- File upload accepts images (jpg, png, webp) and PDFs, max 5MB
- Orders with `pending_verification` status cannot be prepared until admin approves
- Expired orders are automatically set to `cancelled` with `payment_status = 'expired'`
- Admins see a clear visual indicator for orders awaiting payment verification

