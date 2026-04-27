## Goal
Add a clear notice across the business registration / approval flow informing applicants and store owners that **a store will be automatically unregistered and removed from the Kota Kings SA platform if it is not used for more than 14 days after being registered.**

## Where the notice will appear

1. **Business Registration form** (`src/pages/RegisterBusiness.tsx`)
   - A prominent warning callout (yellow/red gradient alert) shown above the submit button so applicants see it before submitting.

2. **Auth page – "Register Your Business" toggle section** (`src/pages/Auth.tsx`)
   - Short inline notice underneath the toggle so it's visible during signup.

3. **Application Status page** (`src/pages/ApplicationStatus.tsx`)
   - Notice displayed once an application is approved, reminding the new owner to start using their store within 14 days.

4. **My Store / Vendor Management page** (`src/pages/VendorManagement.tsx`)
   - Persistent informational banner at the top for store owners, restating the 14-day inactivity policy.

5. **Approval email** (`supabase/functions/approve-business-application/index.ts`)
   - Append a paragraph in the approval email body explaining the 14-day inactivity rule.

## Notice copy (consistent everywhere)
> ⚠️ **Important:** Stores that remain inactive for more than **14 days** after registration will be automatically unregistered and removed from the Kota Kings SA platform. Please start managing your menu, orders, or store profile within this period to keep your store active.

## Notes
- This plan only adds the **notice/messaging**. It does not implement automated deletion of inactive stores. If you'd like the actual auto-removal job (a scheduled edge function + activity tracking), say so and I'll add it as a follow-up.
- All notices use the existing kota-red / kota-yellow styling for consistency.