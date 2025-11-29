-- Create storage bucket for vendor images
INSERT INTO storage.buckets (id, name, public) 
VALUES ('vendor-images', 'vendor-images', true)
ON CONFLICT (id) DO NOTHING;

-- Allow anyone to view vendor images
CREATE POLICY "Anyone can view vendor images"
ON storage.objects FOR SELECT
USING (bucket_id = 'vendor-images');

-- Allow authenticated admins to upload vendor images
CREATE POLICY "Admins can upload vendor images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'vendor-images' AND has_role(auth.uid(), 'admin'::app_role));

-- Allow admins to update vendor images
CREATE POLICY "Admins can update vendor images"
ON storage.objects FOR UPDATE
USING (bucket_id = 'vendor-images' AND has_role(auth.uid(), 'admin'::app_role));

-- Allow admins to delete vendor images
CREATE POLICY "Admins can delete vendor images"
ON storage.objects FOR DELETE
USING (bucket_id = 'vendor-images' AND has_role(auth.uid(), 'admin'::app_role));

-- Create contact messages table for vendor contact forms
CREATE TABLE public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id uuid REFERENCES public.vendors(id) ON DELETE CASCADE NOT NULL,
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  customer_phone text,
  message text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  is_read boolean DEFAULT false
);

-- Enable RLS on contact_messages
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- Anyone can send messages to vendors
CREATE POLICY "Anyone can create contact messages"
ON public.contact_messages FOR INSERT
WITH CHECK (true);

-- Vendor staff can view their messages
CREATE POLICY "Vendor staff can view their messages"
ON public.contact_messages FOR SELECT
USING (is_vendor_staff(auth.uid(), vendor_id) OR has_role(auth.uid(), 'admin'::app_role));

-- Vendor staff can update (mark as read) their messages
CREATE POLICY "Vendor staff can update their messages"
ON public.contact_messages FOR UPDATE
USING (is_vendor_staff(auth.uid(), vendor_id) OR has_role(auth.uid(), 'admin'::app_role));

-- Admins can delete messages
CREATE POLICY "Admins can delete messages"
ON public.contact_messages FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));