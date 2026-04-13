

## Plan: Business Registration with Review Message

### What changes

1. **Auth.tsx** — Add a "Register Your Business" toggle on the signup form. When enabled, show extra fields: business name, business address, business phone, and business description. Pass this data through to the verify-email page via route state.

2. **VerifyEmail.tsx** — After successful verification:
   - If it's a business signup, invoke the `notify-business-registration` edge function with business details
   - Instead of navigating to home, navigate to a new "under review" page

3. **New page: `BusinessPending.tsx`** — A styled page (matching auth glassmorphism) showing a message: "Your business registration request is under review. Kota Kings SA will send you an email for approval or decline." with a button to go back to sign in.

4. **New edge function: `notify-business-registration/index.ts`** — Receives business data, inserts a vendor record with `status: 'pending'` into the `vendors` table (using service role), then looks up the admin profile (`chaukekolanecassius@gmail.com`) and sends a push notification via the existing `send-push-notification` function.

5. **App.tsx** — Add route `/business-pending` for the new page.

### Flow
- User toggles "Register Your Business" on signup → fills business fields → verifies email code → edge function creates pending vendor + notifies admin → user sees "under review" message page

### Files to create/modify
- `src/pages/Auth.tsx` — Add business toggle and fields
- `src/pages/VerifyEmail.tsx` — Handle business flow after verification
- `src/pages/BusinessPending.tsx` — New "under review" page
- `src/App.tsx` — Add route
- `supabase/functions/notify-business-registration/index.ts` — New edge function

