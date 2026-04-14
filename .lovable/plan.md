

## Plan: Simplify Business Signup to Essential Fields Only

### What changes

The business signup form on the Auth page currently collects business name, address, phone, and description. The user wants to simplify this to only collect essential info during signup. Once the admin approves the business, the vendor owner will complete the remaining details through the existing Vendor Management page (which already has full vendor editing capabilities).

### Changes

1. **Auth.tsx** — Reduce business signup fields to only **Business Name** and **Business Phone** (essential for admin to review). Remove address and description fields from the signup form. Remove the `businessAddress` and `businessDescription` state variables and their references in the navigation state.

2. **VerifyEmail.tsx** — Remove `businessAddress` and `businessDescription` from the navigation state destructuring (keep only businessName and businessPhone).

3. **notify-business-registration edge function** — Keep working as-is but address/description will be null (already handled with `|| null` fallbacks).

4. **BusinessPending.tsx** — Update the message to tell the user that once approved, they'll need to complete their vendor profile with full details (logo, address, menu, etc.) through the platform.

### Flow after this change
1. User signs up with "Register Your Business" → enters only business name + phone
2. Verifies email → vendor record created with `pending` status → admin notified
3. User sees "Under Review" page explaining they'll complete full details after approval
4. Admin approves → vendor owner logs in → goes to Vendor Management to fill in address, description, logo, operating hours, menu items, etc. (all existing functionality)

### Files to modify
- `src/pages/Auth.tsx` — Remove address/description fields, keep only business name + phone
- `src/pages/VerifyEmail.tsx` — Clean up unused business state
- `src/pages/BusinessPending.tsx` — Update message to mention completing profile after approval

