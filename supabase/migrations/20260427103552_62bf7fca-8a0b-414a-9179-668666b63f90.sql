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
      IF NEW.owner_id IS NULL THEN
        UPDATE public.vendors
        SET owner_id = v_user_id,
            updated_at = now()
        WHERE id = NEW.id
          AND owner_id IS NULL;
      END IF;

      INSERT INTO public.vendor_roles (user_id, vendor_id, role)
      VALUES (v_user_id, NEW.id, 'owner')
      ON CONFLICT (user_id, vendor_id) DO UPDATE
      SET role = EXCLUDED.role;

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
DROP TRIGGER IF EXISTS vendors_link_owner_on_approval ON public.vendors;
CREATE TRIGGER after_vendor_approval_link_owner
AFTER INSERT OR UPDATE OF status, owner_id ON public.vendors
FOR EACH ROW EXECUTE FUNCTION public.link_vendor_owner_on_approval();