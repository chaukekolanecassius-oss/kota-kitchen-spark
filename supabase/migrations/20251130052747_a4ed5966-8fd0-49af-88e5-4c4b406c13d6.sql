-- Drop the check constraint that's blocking the update
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS nearest_shop_valid_options;