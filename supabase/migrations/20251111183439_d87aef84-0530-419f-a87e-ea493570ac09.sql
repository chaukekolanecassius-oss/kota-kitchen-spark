-- Phase 1: Database Architecture Foundation

-- 1. Update app_role enum to add vendor roles
ALTER TYPE app_role ADD VALUE IF NOT EXISTS 'vendor_owner';
ALTER TYPE app_role ADD VALUE IF NOT EXISTS 'vendor_manager';
ALTER TYPE app_role ADD VALUE IF NOT EXISTS 'vendor_staff';

-- 2. Create vendors table
CREATE TABLE public.vendors (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  business_name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  logo_url TEXT,
  banner_url TEXT,
  owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'suspended', 'inactive')),
  operating_hours JSONB DEFAULT '{}',
  location TEXT,
  phone TEXT,
  email TEXT,
  commission_rate NUMERIC DEFAULT 10.00,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 3. Create vendor_roles table
CREATE TABLE public.vendor_roles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'manager', 'staff')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, vendor_id)
);

-- 4. Create menu_items table
CREATE TABLE public.menu_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC NOT NULL,
  image_url TEXT,
  category TEXT NOT NULL,
  is_available BOOLEAN DEFAULT true,
  preparation_time INTEGER DEFAULT 15,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 5. Create vendor_settings table
CREATE TABLE public.vendor_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  vendor_id UUID NOT NULL UNIQUE REFERENCES public.vendors(id) ON DELETE CASCADE,
  accepts_delivery BOOLEAN DEFAULT true,
  accepts_pickup BOOLEAN DEFAULT true,
  minimum_order_amount NUMERIC DEFAULT 0,
  delivery_radius_km NUMERIC DEFAULT 10,
  auto_accept_orders BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 6. Update orders table to add vendor relationship
ALTER TABLE public.orders ADD COLUMN vendor_id UUID REFERENCES public.vendors(id);

-- 7. Update delivery_groups table
ALTER TABLE public.delivery_groups ADD COLUMN notes TEXT;

-- 8. Enable RLS on new tables
ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_settings ENABLE ROW LEVEL SECURITY;

-- 9. Create helper functions
CREATE OR REPLACE FUNCTION public.has_vendor_role(_user_id UUID, _vendor_id UUID, _role TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.vendor_roles
    WHERE user_id = _user_id
      AND vendor_id = _vendor_id
      AND role = _role
  )
$$;

CREATE OR REPLACE FUNCTION public.get_user_vendor_ids(_user_id UUID)
RETURNS SETOF UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT vendor_id
  FROM public.vendor_roles
  WHERE user_id = _user_id
$$;

CREATE OR REPLACE FUNCTION public.is_vendor_staff(_user_id UUID, _vendor_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.vendor_roles
    WHERE user_id = _user_id
      AND vendor_id = _vendor_id
  )
$$;

-- 10. RLS Policies for vendors table
CREATE POLICY "Anyone can view active vendors"
ON public.vendors
FOR SELECT
USING (status = 'active');

CREATE POLICY "Admins can view all vendors"
ON public.vendors
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Vendor owners can update their vendor"
ON public.vendors
FOR UPDATE
TO authenticated
USING (
  public.has_vendor_role(auth.uid(), id, 'owner')
  OR public.has_role(auth.uid(), 'admin'::app_role)
);

CREATE POLICY "Admins can insert vendors"
ON public.vendors
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete vendors"
ON public.vendors
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- 11. RLS Policies for vendor_roles table
CREATE POLICY "Users can view their own vendor roles"
ON public.vendor_roles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Vendor owners can manage roles for their vendor"
ON public.vendor_roles
FOR ALL
TO authenticated
USING (
  public.has_vendor_role(auth.uid(), vendor_id, 'owner')
  OR public.has_role(auth.uid(), 'admin'::app_role)
);

-- 12. RLS Policies for menu_items table
CREATE POLICY "Anyone can view available menu items"
ON public.menu_items
FOR SELECT
USING (is_available = true);

CREATE POLICY "Vendor staff can view their menu items"
ON public.menu_items
FOR SELECT
TO authenticated
USING (
  public.is_vendor_staff(auth.uid(), vendor_id)
  OR public.has_role(auth.uid(), 'admin'::app_role)
);

CREATE POLICY "Vendor staff can insert menu items"
ON public.menu_items
FOR INSERT
TO authenticated
WITH CHECK (
  public.is_vendor_staff(auth.uid(), vendor_id)
  OR public.has_role(auth.uid(), 'admin'::app_role)
);

CREATE POLICY "Vendor staff can update their menu items"
ON public.menu_items
FOR UPDATE
TO authenticated
USING (
  public.is_vendor_staff(auth.uid(), vendor_id)
  OR public.has_role(auth.uid(), 'admin'::app_role)
);

CREATE POLICY "Vendor staff can delete their menu items"
ON public.menu_items
FOR DELETE
TO authenticated
USING (
  public.is_vendor_staff(auth.uid(), vendor_id)
  OR public.has_role(auth.uid(), 'admin'::app_role)
);

-- 13. RLS Policies for vendor_settings table
CREATE POLICY "Vendor staff can view their settings"
ON public.vendor_settings
FOR SELECT
TO authenticated
USING (
  public.is_vendor_staff(auth.uid(), vendor_id)
  OR public.has_role(auth.uid(), 'admin'::app_role)
);

CREATE POLICY "Vendor owners can update their settings"
ON public.vendor_settings
FOR UPDATE
TO authenticated
USING (
  public.has_vendor_role(auth.uid(), vendor_id, 'owner')
  OR public.has_role(auth.uid(), 'admin'::app_role)
);

CREATE POLICY "System can insert vendor settings"
ON public.vendor_settings
FOR INSERT
TO authenticated
WITH CHECK (
  public.has_vendor_role(auth.uid(), vendor_id, 'owner')
  OR public.has_role(auth.uid(), 'admin'::app_role)
);

-- 14. Update orders RLS to include vendor access
CREATE POLICY "Vendor staff can view their vendor orders"
ON public.orders
FOR SELECT
TO authenticated
USING (
  public.is_vendor_staff(auth.uid(), vendor_id)
  OR public.has_role(auth.uid(), 'admin'::app_role)
  OR auth.uid() = user_id
);

CREATE POLICY "Vendor staff can update their vendor orders"
ON public.orders
FOR UPDATE
TO authenticated
USING (
  public.is_vendor_staff(auth.uid(), vendor_id)
  OR public.has_role(auth.uid(), 'admin'::app_role)
);

-- 15. Add triggers for updated_at columns
CREATE TRIGGER update_vendors_updated_at
BEFORE UPDATE ON public.vendors
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_menu_items_updated_at
BEFORE UPDATE ON public.menu_items
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_vendor_settings_updated_at
BEFORE UPDATE ON public.vendor_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- 16. Create indexes for performance
CREATE INDEX idx_vendors_slug ON public.vendors(slug);
CREATE INDEX idx_vendors_status ON public.vendors(status);
CREATE INDEX idx_vendor_roles_user_id ON public.vendor_roles(user_id);
CREATE INDEX idx_vendor_roles_vendor_id ON public.vendor_roles(vendor_id);
CREATE INDEX idx_menu_items_vendor_id ON public.menu_items(vendor_id);
CREATE INDEX idx_menu_items_category ON public.menu_items(category);
CREATE INDEX idx_orders_vendor_id ON public.orders(vendor_id);

-- 17. Insert Kota Kings as first vendor and migrate data
INSERT INTO public.vendors (
  business_name,
  slug,
  description,
  status,
  location,
  phone,
  email,
  operating_hours
) VALUES (
  'Kota Kings',
  'kota-kings',
  'The original home of authentic Kota - South Africa''s favorite street food!',
  'active',
  'Johannesburg, South Africa',
  '+27 12 345 6789',
  'orders@kotakings.co.za',
  '{
    "monday": {"open": "08:00", "close": "22:00"},
    "tuesday": {"open": "08:00", "close": "22:00"},
    "wednesday": {"open": "08:00", "close": "22:00"},
    "thursday": {"open": "08:00", "close": "22:00"},
    "friday": {"open": "08:00", "close": "23:00"},
    "saturday": {"open": "09:00", "close": "23:00"},
    "sunday": {"open": "09:00", "close": "22:00"}
  }'::jsonb
);

-- 18. Create vendor settings for Kota Kings
INSERT INTO public.vendor_settings (vendor_id, accepts_delivery, accepts_pickup, minimum_order_amount)
SELECT id, true, true, 50.00
FROM public.vendors
WHERE slug = 'kota-kings';

-- 19. Update existing orders to link to Kota Kings
UPDATE public.orders
SET vendor_id = (SELECT id FROM public.vendors WHERE slug = 'kota-kings')
WHERE vendor_id IS NULL;