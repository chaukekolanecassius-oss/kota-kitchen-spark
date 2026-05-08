ALTER TABLE public.vendors
  ADD COLUMN IF NOT EXISTS rating numeric(3,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS rating_count integer NOT NULL DEFAULT 0;

ALTER TABLE public.menu_items
  ADD COLUMN IF NOT EXISTS rating numeric(3,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS rating_count integer NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_vendors_status_rating
  ON public.vendors (status, rating DESC);

CREATE INDEX IF NOT EXISTS idx_menu_items_vendor_available
  ON public.menu_items (vendor_id, is_available);

CREATE INDEX IF NOT EXISTS idx_menu_items_available_rating
  ON public.menu_items (is_available, rating DESC);