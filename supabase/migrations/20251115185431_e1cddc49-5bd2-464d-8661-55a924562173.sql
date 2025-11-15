-- Add nearest_shop field to profiles table
ALTER TABLE public.profiles 
ADD COLUMN nearest_shop TEXT;

-- Add a check constraint to ensure only valid store IDs are allowed
ALTER TABLE public.profiles
ADD CONSTRAINT nearest_shop_valid_options 
CHECK (nearest_shop IN ('mavambe', 'blocka', 'town', 'makhuva', 'maniini', 'tshakhuma') OR nearest_shop IS NULL);