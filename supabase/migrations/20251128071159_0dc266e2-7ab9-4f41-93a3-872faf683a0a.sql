-- Add missing columns to vendors table for the vendor management system
ALTER TABLE public.vendors 
ADD COLUMN IF NOT EXISTS place text,
ADD COLUMN IF NOT EXISTS address text,
ADD COLUMN IF NOT EXISTS owner_name text,
ADD COLUMN IF NOT EXISTS delivery_available boolean DEFAULT false;

-- Update operating_hours column to be text type if needed (for simpler input)
-- Note: The existing operating_hours is jsonb, we'll use it as-is or add a text column
ALTER TABLE public.vendors 
ADD COLUMN IF NOT EXISTS opening_hours_text text;

-- Create RLS policy for public to view only approved vendors
DROP POLICY IF EXISTS "Anyone can view active vendors" ON public.vendors;

CREATE POLICY "Anyone can view approved vendors" 
ON public.vendors 
FOR SELECT 
USING (status = 'approved' OR has_role(auth.uid(), 'admin'::app_role));