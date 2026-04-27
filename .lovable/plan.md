# Goal

When a business application is approved, the applicant must:
1. Be told to sign out and sign back in (with the same email + password used at registration).
2. After signing back in, immediately see **My Store**, **Order Management**, **Loyalty Rewards**, and **Redeem Reward** in their account menu.
3. Receive an email AND a push notification confirming approval.

The current system works partially, but has gaps that cause some approved vendors to sign back in and see nothing new.

---

# Root causes identified

1. **Email-case mismatch.** Some vendor emails are stored with capital letters (e.g. `Peterson331@gmail.com`, `Chaukekolanecassius@gmail.com`). The `link_vendor_owner_on_approval` trigger uses `LOWER()` — good — but `handle_new_user` already does too. However, `MAAKE'S KOTAS` is approved with `owner_id = NULL`, meaning the auth user for `peterson331@gmail.com` does not exist yet. When that user finally signs up, the vendor link will only happen if `handle_new_user` runs successfully (it should, but worth backfilling on sign-in too).
2. **Realtime auto-signout is fragile.** The `business_applications` realtime listener only fires if the applicant is online and connected at the moment of approval. If they were offline, the toast and forced sign-out never happen. They may keep using a stale session that doesn't have vendor roles loaded yet.
3. **Sign-in does not re-sync vendor roles defensively.** If a user was signed in *before* approval, then signs out and back in, the JWT is fresh but `fetchVendorRoles` only reads from `vendor_roles`. If for any reason the linking trigger didn't fire (e.g. vendor row updated via a path that bypassed the trigger, or no matching auth user existed at approval time), the user will see nothing.
4. **Approval flow only updates `vendors.status`** in `PendingApplicationsCard`. The trigger handles owner linking — but only for `vendors`, not for legacy `business_applications` rows that have `vendor_id = NULL` (e.g. "Kota kongs" — approved but has no vendor row, so the user can never become an owner).

---

# Plan

## 1. Make sign-in self-heal vendor roles (defensive backfill)

In `src/hooks/useAuth.tsx`, after a successful sign-in (inside `onAuthStateChange` when `event === 'SIGNED_IN'`), call a new edge function `sync-vendor-owner` that:
- Looks up all vendors where `LOWER(email) = LOWER(user.email)` AND `status = 'approved'`.
- For each match: sets `owner_id` if NULL, inserts `vendor_roles (user_id, vendor_id, 'owner')` (idempotent via `ON CONFLICT DO NOTHING`).
- Returns the count of links established.

After it returns, re-run `fetchVendorRoles(user.id)` so the UI updates immediately without a page reload.

Why an edge function: it uses the service role key, bypassing RLS, so it works even if the client lacks permission to write `vendor_roles` directly.

## 2. Fix the approval flow to always create/link a vendor row

Update `src/components/PendingApplicationsCard.tsx` `approve()`:
- If `app.vendor_id` is NULL (legacy applications), create a vendor row from the application's data first, then update the application with the new `vendor_id` before flipping status to `approved`. This ensures the trigger can run and the user becomes an owner.
- Make the operation use an edge function `approve-business-application` (service role) so it succeeds atomically and bypasses RLS edge cases.

## 3. Make the auto sign-out toast more reliable

Keep the realtime listener but also:
- On every page load, if the user is signed in, check whether any vendor matching their email is `approved` AND they are NOT yet listed in `vendor_roles`. If so, show the same toast suggesting they sign out and back in (in case realtime missed it).
- This gives a fallback for users who were offline at approval time.

## 4. Backfill existing data

One-off SQL migration to:
- Find vendors with `status = 'approved'` and `owner_id IS NULL`, attempt linking by email lookup against `auth.users`.
- Find approved `business_applications` with no `vendor_id`, create matching vendor rows from application data and run the same linking.

## 5. Verify email + push delivery

The `notify-business-application` edge function already:
- Sends an email via Resend with sign-out/sign-in instructions ✓
- Sends a push via `send-push-notification` if the applicant has an account ✓

We will:
- Add fallback push delivery via OneSignal player_id lookup from `profiles.onesignal_player_id` (in addition to the existing path).
- Add console logs of email/push delivery status to edge function output for easier debugging.

---

# Files to change

- `src/hooks/useAuth.tsx` — call sync-vendor-owner on SIGNED_IN; add stale-state detection on load.
- `src/components/PendingApplicationsCard.tsx` — route approval through new edge function.
- `supabase/functions/sync-vendor-owner/index.ts` — NEW. Idempotent owner linking.
- `supabase/functions/approve-business-application/index.ts` — NEW. Atomic approve + vendor create + link.
- `supabase/functions/notify-business-application/index.ts` — add OneSignal fallback path + logs.
- One database migration:
  - Backfill missing `owner_id`s on approved vendors.
  - Create vendor rows for approved applications that lack one.
  - (Optional) Add a trigger on `business_applications` so an UPDATE to `status = 'approved'` propagates to the linked `vendors` row's status — guarantees the existing `vendors_link_owner_on_approval` trigger fires.

---

# Expected outcome

- Approval → applicant gets email and push notification telling them to sign back in.
- If they're online: auto-toast + auto sign-out after 4 seconds.
- They sign back in with the **same email/password used at registration** → the SIGNED_IN handler calls `sync-vendor-owner`, which guarantees `vendor_roles` exists → `isVendorOwner = true` → menu immediately shows **My Store, Order Management, Loyalty Rewards, Redeem Reward**.
- Even legacy/edge-case approved vendors are healed automatically.
