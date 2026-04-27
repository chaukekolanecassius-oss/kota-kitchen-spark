
-- 1) Backfill: link owner_id and vendor_roles for approved vendors that have no owner yet
DO $$
DECLARE
  v RECORD;
  u_id uuid;
BEGIN
  FOR v IN SELECT id, email FROM public.vendors WHERE status = 'approved' AND owner_id IS NULL LOOP
    SELECT id INTO u_id FROM auth.users WHERE LOWER(email) = LOWER(v.email) LIMIT 1;
    IF u_id IS NOT NULL THEN
      UPDATE public.vendors SET owner_id = u_id WHERE id = v.id;
      INSERT INTO public.vendor_roles (user_id, vendor_id, role)
      VALUES (u_id, v.id, 'owner') ON CONFLICT DO NOTHING;
    END IF;
  END LOOP;
END $$;

-- 2) Backfill: ensure every approved vendor has a vendor_roles row for the owner
INSERT INTO public.vendor_roles (user_id, vendor_id, role)
SELECT v.owner_id, v.id, 'owner'
FROM public.vendors v
WHERE v.status = 'approved' AND v.owner_id IS NOT NULL
ON CONFLICT DO NOTHING;

-- 3) Backfill: for approved business_applications without a vendor_id, create vendors
DO $$
DECLARE
  a RECORD;
  new_vendor_id uuid;
  new_slug text;
BEGIN
  FOR a IN SELECT * FROM public.business_applications WHERE status = 'approved' AND vendor_id IS NULL LOOP
    new_slug := lower(regexp_replace(coalesce(a.business_name,'store'),'[^a-zA-Z0-9]+','-','g')) || '-' || substr(gen_random_uuid()::text,1,6);
    INSERT INTO public.vendors (
      business_name, email, phone, owner_name, category, description, province, town,
      address, landmark, delivery_available, min_order, delivery_fee, whatsapp_number,
      instagram_url, facebook_url, tiktok_url, logo_url, photo_urls, slug, status
    ) VALUES (
      a.business_name, a.email, a.phone, a.owner_name, a.category, a.description, a.province, a.town,
      a.address, a.landmark, coalesce(a.delivery_available,false), coalesce(a.min_order,0), coalesce(a.delivery_fee,0), a.whatsapp_number,
      a.instagram_url, a.facebook_url, a.tiktok_url, a.logo_url, coalesce(a.photo_urls,'{}'), new_slug, 'approved'
    ) RETURNING id INTO new_vendor_id;

    UPDATE public.business_applications SET vendor_id = new_vendor_id WHERE id = a.id;
  END LOOP;
END $$;

-- 4) Safety trigger: when business_application status flips to approved, propagate to its vendor
CREATE OR REPLACE FUNCTION public.propagate_application_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status = 'approved' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status) THEN
    IF NEW.vendor_id IS NOT NULL THEN
      UPDATE public.vendors
      SET status = 'approved'
      WHERE id = NEW.vendor_id
        AND status IS DISTINCT FROM 'approved';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS apps_propagate_approval ON public.business_applications;
CREATE TRIGGER apps_propagate_approval
AFTER INSERT OR UPDATE OF status ON public.business_applications
FOR EACH ROW EXECUTE FUNCTION public.propagate_application_approval();
