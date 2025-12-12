-- Add delivery_fee column to orders table to store the actual fee at time of order
ALTER TABLE public.orders ADD COLUMN delivery_fee numeric DEFAULT 0;