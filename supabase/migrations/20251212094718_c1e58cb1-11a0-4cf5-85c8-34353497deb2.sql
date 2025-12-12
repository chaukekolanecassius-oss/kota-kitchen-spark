-- Add hero_url column to vendors table for store hero images
ALTER TABLE public.vendors ADD COLUMN IF NOT EXISTS hero_url text;