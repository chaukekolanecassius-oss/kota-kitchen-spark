-- Safely replace approval triggers and repair existing approved vendor links

DROP TRIGGER IF EXISTS before_business_application_approval_sync ON public.business_applications;
DROP TRIGGER IF EXISTS after_business_application_approval_sync ON public.business_applications;
DROP TRIGGER IF EXISTS after_vendor_approval_link_owner ON public.vendors;

CREATE TRIGGER before_business_application_approval_sync
BEFORE INSERT OR UPDATE OF status, vendor_id, user_id ON public.business_applications
FOR EACH ROW
EXECUTE FUNCTION public.propagate_application_approval();

CREATE TRIGGER after_vendor_approval_link_owner
AFTER INSERT OR UPDATE OF status, owner_id ON public.vendors
FOR EACH ROW
EXECUTE FUNCTION public.link_vendor_owner_on_approval();

UPDATE public.vendors v
SET owner_id = p.user_id,
    updated_at = now()
FROM public.profiles p
WHERE v.status = 'approved'
  AND v.owner_id IS NULL
  AND v.email IS NOT NULL
  AND lower(v.email) = lower(p.email);

INSERT INTO public.vendor_roles (user_id, vendor_id, role)
SELECT v.owner_id, v.id, 'owner'
FROM public.vendors v
WHERE v.status = 'approved'
  AND v.owner_id IS NOT NULL
ON CONFLICT (user_id, vendor_id) DO UPDATE
SET role = EXCLUDED.role;

UPDATE public.business_applications ba
SET user_id = p.user_id,
    updated_at = now()
FROM public.profiles p
WHERE ba.user_id IS NULL
  AND ba.email IS NOT NULL
  AND lower(ba.email) = lower(p.email);

UPDATE public.vendors v
SET status = 'approved',
    updated_at = now()
FROM public.business_applications ba
WHERE ba.status = 'approved'
  AND ba.vendor_id = v.id
  AND v.status IS DISTINCT FROM 'approved';