

## Plan: Vendor Profile Completion Page After Approval

### Problem
When a business is approved, the vendor owner logs in but has no way to complete their profile (address, description, opening hours, delivery settings, etc.). Currently only the super admin can fill these in via Vendor Management.

### Solution
Create a new **VendorProfileSetup** page that approved vendor owners are redirected to if their vendor profile is incomplete. This page mirrors the registration form from the Vendor Management page but is self-service for the vendor owner.

### How it works

1. **New page: `src/pages/VendorProfileSetup.tsx`**
   - A form with the same fields as the "Register Vendor" tab in Vendor Management: Place, Address, Owner Name, Description, Opening Hours, Delivery toggle + fee
   - Pre-fills business name and phone (already saved during signup)
   - On submit, updates the vendor record in the `vendors` table
   - After successful submission, navigates to `/orders` (Order Management page)

2. **New route in `App.tsx`**
   - Add `/vendor/setup` route pointing to VendorProfileSetup

3. **Auto-redirect logic in `App.tsx` or a wrapper component**
   - When a vendor owner logs in, check if their vendor record has key fields missing (e.g., `place` is null/empty)
   - If incomplete → redirect to `/vendor/setup`
   - If complete → allow normal navigation (they see Orders Management)

4. **Redirect logic in Navbar or Auth**
   - After login, if `isVendorOwner` is true and vendor profile is incomplete, redirect to `/vendor/setup`
   - The check queries the `vendors` table for the owner's vendor to see if `place` is filled

### Files to create/modify
- **Create** `src/pages/VendorProfileSetup.tsx` — Self-service vendor profile form
- **Modify** `src/App.tsx` — Add the new route
- **Modify** `src/hooks/useAuth.tsx` — Add a `vendorProfileComplete` boolean based on vendor data
- **Modify** `src/pages/Auth.tsx` or `src/components/Navbar.tsx` — Add redirect to `/vendor/setup` for incomplete vendor profiles

### Technical details
- The VendorProfileSetup page uses `supabase.from('vendors').update(...)` with the owner's vendor ID (from `vendorIds[0]`)
- RLS already allows vendor owners to update their own vendor record
- The "profile complete" check looks for `place` being non-null (the key required field)
- No database changes needed — existing tables and RLS policies support this

