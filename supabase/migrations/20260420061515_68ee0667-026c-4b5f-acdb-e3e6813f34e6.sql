-- Backfill missing owner vendor_roles for vendors that have already claimed credentials
INSERT INTO public.vendor_roles (user_id, vendor_id, role)
SELECT v.owner_id, v.id, 'owner'
FROM public.vendors v
WHERE v.business_credentials_claimed = true
  AND v.owner_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM public.vendor_roles vr
    WHERE vr.vendor_id = v.id
      AND vr.user_id = v.owner_id
      AND vr.role = 'owner'
  );