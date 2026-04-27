-- Ensure auth user creation links matching vendor ownership and default user role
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
  VALUES (NEW.id, lower(NEW.email), NEW.raw_user_meta_data->>'full_name')
  ON CONFLICT (user_id) DO UPDATE
  SET email = EXCLUDED.email,
      full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
      updated_at = now();

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user')
  ON CONFLICT (user_id, role) DO NOTHING;

  FOR vendor_record IN
    SELECT id, owner_id
    FROM public.vendors
    WHERE lower(email) = lower(NEW.email)
      AND status = 'approved'
  LOOP
    IF vendor_record.owner_id IS NULL THEN
      UPDATE public.vendors
      SET owner_id = NEW.id,
          updated_at = now()
      WHERE id = vendor_record.id;
    END IF;

    INSERT INTO public.vendor_roles (user_id, vendor_id, role)
    VALUES (NEW.id, vendor_record.id, 'owner')
    ON CONFLICT (user_id, vendor_id, role) DO NOTHING;
  END LOOP;

  UPDATE public.business_applications
  SET user_id = NEW.id,
      updated_at = now()
  WHERE user_id IS NULL
    AND lower(email) = lower(NEW.email);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Link matching account ownership whenever a vendor becomes approved
CREATE OR REPLACE FUNCTION public.link_vendor_owner_on_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user_id uuid;
BEGIN
  IF NEW.status = 'approved' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status OR OLD.owner_id IS DISTINCT FROM NEW.owner_id) THEN
    IF NEW.owner_id IS NOT NULL THEN
      v_user_id := NEW.owner_id;
    ELSE
      SELECT id INTO v_user_id
      FROM auth.users
      WHERE lower(email) = lower(NEW.email)
      LIMIT 1;
    END IF;

    IF v_user_id IS NOT NULL THEN
      NEW.owner_id := COALESCE(NEW.owner_id, v_user_id);

      INSERT INTO public.vendor_roles (user_id, vendor_id, role)
      VALUES (v_user_id, NEW.id, 'owner')
      ON CONFLICT (user_id, vendor_id, role) DO NOTHING;

      UPDATE public.business_applications
      SET user_id = COALESCE(user_id, v_user_id),
          updated_at = now()
      WHERE vendor_id = NEW.id
        AND lower(email) = lower(NEW.email);
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS before_vendor_approval_link_owner ON public.vendors;
CREATE TRIGGER before_vendor_approval_link_owner
BEFORE INSERT OR UPDATE OF status, owner_id ON public.vendors
FOR EACH ROW EXECUTE FUNCTION public.link_vendor_owner_on_approval();

-- Propagate application approval to the linked vendor
CREATE OR REPLACE FUNCTION public.propagate_application_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user_id uuid;
BEGIN
  IF NEW.status = 'approved' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status) THEN
    IF NEW.user_id IS NULL THEN
      SELECT id INTO v_user_id
      FROM auth.users
      WHERE lower(email) = lower(NEW.email)
      LIMIT 1;
      NEW.user_id := v_user_id;
    ELSE
      v_user_id := NEW.user_id;
    END IF;

    IF NEW.vendor_id IS NOT NULL THEN
      UPDATE public.vendors
      SET status = 'approved',
          owner_id = COALESCE(owner_id, v_user_id),
          updated_at = now()
      WHERE id = NEW.vendor_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS before_application_approval_sync ON public.business_applications;
CREATE TRIGGER before_application_approval_sync
BEFORE INSERT OR UPDATE OF status ON public.business_applications
FOR EACH ROW EXECUTE FUNCTION public.propagate_application_approval();