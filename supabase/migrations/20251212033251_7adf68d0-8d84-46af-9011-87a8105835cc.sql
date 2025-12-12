-- Add delivery_fee column to vendors table
ALTER TABLE public.vendors 
ADD COLUMN IF NOT EXISTS delivery_fee numeric DEFAULT 0;