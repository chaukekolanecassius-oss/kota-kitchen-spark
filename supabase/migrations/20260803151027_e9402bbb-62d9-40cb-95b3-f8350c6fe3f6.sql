-- 1. verification_codes: lock down completely (service-role/edge-function only)
DROP POLICY IF EXISTS "Anyone can view verification codes" ON public.verification_codes;
DROP POLICY IF EXISTS "Anyone can insert verification codes" ON public.verification_codes;
DROP POLICY IF EXISTS "Anyone can delete verification codes" ON public.verification_codes;
REVOKE ALL ON public.verification_codes FROM anon, authenticated;
GRANT ALL ON public.verification_codes TO service_role;

-- 2. pending_payments: remove always-true update policy
DROP POLICY IF EXISTS "Service role can update pending payments" ON public.pending_payments;
CREATE POLICY "Service role can update pending payments"
ON public.pending_payments FOR UPDATE TO service_role
USING (true) WITH CHECK (true);
CREATE POLICY "Admins can update pending payments"
ON public.pending_payments FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- 3. delivery_groups: authenticated users only
DROP POLICY IF EXISTS "Everyone can view delivery groups" ON public.delivery_groups;
CREATE POLICY "Authenticated users can view delivery groups"
ON public.delivery_groups FOR SELECT TO authenticated USING (true);
REVOKE SELECT ON public.delivery_groups FROM anon;

-- 4. load_shedding_schedules: internal operational data -> staff only
DROP POLICY IF EXISTS "Anyone can view load shedding schedules" ON public.load_shedding_schedules;
CREATE POLICY "Staff can view load shedding schedules"
ON public.load_shedding_schedules FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role) OR public.is_vendor_staff(auth.uid(), vendor_id));
REVOKE SELECT ON public.load_shedding_schedules FROM anon;

-- 5. vendors: hide owner PII + banking details from public column access
REVOKE SELECT ON public.vendors FROM anon, authenticated;
GRANT SELECT (
  id, business_name, slug, description, logo_url, banner_url, hero_url, owner_id, status,
  operating_hours, location, phone, created_at, updated_at, place, address,
  delivery_available, opening_hours_text, delivery_fee, is_load_shedding,
  business_credentials_claimed, category, province, town, landmark, photo_urls, min_order,
  whatsapp_number, instagram_url, facebook_url, tiktok_url, last_activity_at,
  inactivity_warning_sent_at, rating, rating_count
) ON public.vendors TO anon, authenticated;
GRANT ALL ON public.vendors TO service_role;

CREATE OR REPLACE FUNCTION public.get_vendor_eft_details(_vendor_id uuid)
RETURNS TABLE (
  eft_bank_name text, eft_account_name text, eft_account_number text, eft_branch_code text
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT v.eft_bank_name, v.eft_account_name, v.eft_account_number, v.eft_branch_code
  FROM public.vendors v
  WHERE v.id = _vendor_id
    AND auth.uid() IS NOT NULL
    AND (v.status = 'approved'
         OR public.is_vendor_staff(auth.uid(), v.id)
         OR public.has_role(auth.uid(), 'admin'::public.app_role))
$$;
REVOKE ALL ON FUNCTION public.get_vendor_eft_details(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_vendor_eft_details(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_vendor_private_details(_vendor_id uuid)
RETURNS TABLE (
  id uuid, email text, owner_name text, admin_notes text,
  eft_bank_name text, eft_account_name text, eft_account_number text, eft_branch_code text
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT v.id, v.email, v.owner_name, v.admin_notes,
         v.eft_bank_name, v.eft_account_name, v.eft_account_number, v.eft_branch_code
  FROM public.vendors v
  WHERE v.id = _vendor_id
    AND (
      public.has_role(auth.uid(), 'admin'::public.app_role)
      OR public.is_vendor_staff(auth.uid(), v.id)
      OR v.owner_id = auth.uid()
      OR lower(v.email) = lower((SELECT p.email FROM public.profiles p WHERE p.user_id = auth.uid()))
    )
$$;
REVOKE ALL ON FUNCTION public.get_vendor_private_details(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_vendor_private_details(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_my_vendors()
RETURNS TABLE (
  id uuid, business_name text, status text, category text, description text,
  province text, town text, address text, phone text, email text,
  logo_url text, photo_urls text[], admin_notes text, created_at timestamptz
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT v.id, v.business_name, v.status, v.category, v.description,
         v.province, v.town, v.address, v.phone, v.email,
         v.logo_url, v.photo_urls, v.admin_notes, v.created_at
  FROM public.vendors v
  WHERE auth.uid() IS NOT NULL
    AND (v.owner_id = auth.uid()
         OR lower(v.email) = lower((SELECT p.email FROM public.profiles p WHERE p.user_id = auth.uid())))
$$;
REVOKE ALL ON FUNCTION public.get_my_vendors() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_vendors() TO authenticated, service_role;

-- 6. Public buckets: block listing/enumeration (files still served via public CDN URLs)
DROP POLICY IF EXISTS "Anyone can view vendor images" ON storage.objects;
DROP POLICY IF EXISTS "Email assets are publicly accessible" ON storage.objects;
CREATE POLICY "Staff can list vendor images"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'vendor-images' AND public.can_manage_vendor_image_path(name));

-- 7. Restrict SECURITY DEFINER functions clients must never call directly
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.link_vendor_owner_on_approval() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.propagate_application_approval() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.touch_vendor_activity() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.touch_vendor_activity_self() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.update_top_customer_status() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.cleanup_expired_verification_codes() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.update_expired_reward_codes() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.check_reward_rate_limit(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_next_order_number() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.expire_pending_payments() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.close_expired_delivery_groups() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_or_create_delivery_group() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.reset_delivery_groups() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_user_vendor_ids(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.can_manage_vendor_image_path(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.expire_pending_payments() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.close_expired_delivery_groups() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_or_create_delivery_group() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reset_delivery_groups() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_user_vendor_ids(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.can_manage_vendor_image_path(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO supabase_auth_admin, service_role;