-- Create business_applications table as a separate applications log
CREATE TABLE public.business_applications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID,
  owner_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  business_name TEXT NOT NULL,
  category TEXT,
  description TEXT,
  province TEXT,
  town TEXT,
  address TEXT,
  landmark TEXT,
  operating_hours TEXT,
  delivery_available BOOLEAN DEFAULT false,
  min_order NUMERIC DEFAULT 0,
  delivery_fee NUMERIC DEFAULT 0,
  whatsapp_number TEXT,
  instagram_url TEXT,
  facebook_url TEXT,
  tiktok_url TEXT,
  logo_url TEXT,
  photo_urls TEXT[] DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'pending',
  admin_notes TEXT,
  vendor_id UUID,
  reviewed_by UUID,
  reviewed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Index for fast lookups
CREATE INDEX idx_business_applications_user_id ON public.business_applications(user_id);
CREATE INDEX idx_business_applications_email ON public.business_applications(LOWER(email));
CREATE INDEX idx_business_applications_status ON public.business_applications(status);

-- Enable RLS
ALTER TABLE public.business_applications ENABLE ROW LEVEL SECURITY;

-- Applicants can view their own applications (by user_id or matching email)
CREATE POLICY "Users can view their own applications"
ON public.business_applications
FOR SELECT
USING (
  auth.uid() = user_id
  OR LOWER(email) = LOWER((SELECT profiles.email FROM profiles WHERE profiles.user_id = auth.uid()))
);

-- Authenticated users can create their own applications
CREATE POLICY "Users can create their own applications"
ON public.business_applications
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Admins can view all applications
CREATE POLICY "Admins can view all applications"
ON public.business_applications
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Admins can update applications (approve/reject/notes)
CREATE POLICY "Admins can update applications"
ON public.business_applications
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Admins can delete applications
CREATE POLICY "Admins can delete applications"
ON public.business_applications
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Auto-update updated_at on changes
CREATE TRIGGER update_business_applications_updated_at
BEFORE UPDATE ON public.business_applications
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();