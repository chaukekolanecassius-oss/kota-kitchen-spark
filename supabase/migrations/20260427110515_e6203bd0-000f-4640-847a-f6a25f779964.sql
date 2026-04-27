ALTER TABLE public.vendors
  ADD COLUMN IF NOT EXISTS last_activity_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS inactivity_warning_sent_at timestamptz;

CREATE OR REPLACE FUNCTION public.touch_vendor_activity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
BEGIN
  v_id := COALESCE(NEW.vendor_id, OLD.vendor_id);
  IF v_id IS NOT NULL THEN
    UPDATE public.vendors
    SET last_activity_at = now(),
        inactivity_warning_sent_at = NULL
    WHERE id = v_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.touch_vendor_activity_self()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.last_activity_at IS NOT DISTINCT FROM OLD.last_activity_at THEN
    NEW.last_activity_at := now();
    NEW.inactivity_warning_sent_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_vendors_self_activity ON public.vendors;
CREATE TRIGGER trg_vendors_self_activity
BEFORE UPDATE ON public.vendors
FOR EACH ROW
EXECUTE FUNCTION public.touch_vendor_activity_self();

DROP TRIGGER IF EXISTS trg_menu_items_touch_vendor ON public.menu_items;
CREATE TRIGGER trg_menu_items_touch_vendor
AFTER INSERT OR UPDATE OR DELETE ON public.menu_items
FOR EACH ROW
EXECUTE FUNCTION public.touch_vendor_activity();

DROP TRIGGER IF EXISTS trg_orders_touch_vendor ON public.orders;
CREATE TRIGGER trg_orders_touch_vendor
AFTER INSERT OR UPDATE ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.touch_vendor_activity();

DROP TRIGGER IF EXISTS trg_vendor_settings_touch_vendor ON public.vendor_settings;
CREATE TRIGGER trg_vendor_settings_touch_vendor
AFTER INSERT OR UPDATE ON public.vendor_settings
FOR EACH ROW
EXECUTE FUNCTION public.touch_vendor_activity();

DROP TRIGGER IF EXISTS trg_rewards_touch_vendor ON public.rewards;
CREATE TRIGGER trg_rewards_touch_vendor
AFTER INSERT OR UPDATE ON public.rewards
FOR EACH ROW
EXECUTE FUNCTION public.touch_vendor_activity();