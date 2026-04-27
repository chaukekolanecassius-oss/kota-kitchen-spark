
-- 1) Function: link auth user to vendor as owner when vendor is approved
CREATE OR REPLACE FUNCTION public.link_vendor_owner_on_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
BEGIN
  -- Only act when status transitions to 'approved'
  IF NEW.status = 'approved' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status) THEN
    -- Find auth user matching the vendor email
    SELECT id INTO v_user_id
    FROM auth.users
    WHERE LOWER(email) = LOWER(NEW.email)
    LIMIT 1;

    IF v_user_id IS NOT NULL THEN
      -- Set owner_id if missing
      IF NEW.owner_id IS NULL THEN
        NEW.owner_id := v_user_id;
      END IF;

      -- Insert vendor owner role (idempotent)
      INSERT INTO public.vendor_roles (user_id, vendor_id, role)
      VALUES (v_user_id, NEW.id, 'owner')
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- 2) Trigger on vendors table
DROP TRIGGER IF EXISTS vendors_link_owner_on_approval ON public.vendors;
CREATE TRIGGER vendors_link_owner_on_approval
BEFORE INSERT OR UPDATE OF status ON public.vendors
FOR EACH ROW
EXECUTE FUNCTION public.link_vendor_owner_on_approval();

-- 3) Update handle_new_user so newly-signing-up users also get linked to APPROVED vendors
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  vendor_record RECORD;
BEGIN
  INSERT INTO public.profiles (user_id, email, full_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name');

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user')
  ON CONFLICT (user_id, role) DO NOTHING;

  -- Link as owner of any vendor (any status) matching this email
  FOR vendor_record IN 
    SELECT id, owner_id, status FROM public.vendors WHERE LOWER(email) = LOWER(NEW.email)
  LOOP
    INSERT INTO public.vendor_roles (user_id, vendor_id, role)
    VALUES (NEW.id, vendor_record.id, 'owner')
    ON CONFLICT DO NOTHING;

    -- Set owner_id on vendor if missing
    IF vendor_record.owner_id IS NULL THEN
      UPDATE public.vendors SET owner_id = NEW.id WHERE id = vendor_record.id;
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$;

-- 4) Backfill: link existing approved vendors to their auth users
DO $$
DECLARE
  v RECORD;
  u_id uuid;
BEGIN
  FOR v IN SELECT id, email, owner_id FROM public.vendors WHERE status = 'approved' AND email IS NOT NULL
  LOOP
    SELECT id INTO u_id FROM auth.users WHERE LOWER(email) = LOWER(v.email) LIMIT 1;
    IF u_id IS NOT NULL THEN
      IF v.owner_id IS NULL THEN
        UPDATE public.vendors SET owner_id = u_id WHERE id = v.id;
      END IF;
      INSERT INTO public.vendor_roles (user_id, vendor_id, role)
      VALUES (u_id, v.id, 'owner')
      ON CONFLICT DO NOTHING;
    END IF;
  END LOOP;
END $$;
