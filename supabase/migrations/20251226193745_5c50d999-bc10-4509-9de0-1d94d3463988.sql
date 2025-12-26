-- Add card payment toggle to vendor_settings
ALTER TABLE public.vendor_settings 
ADD COLUMN IF NOT EXISTS accepts_card_payment boolean DEFAULT true;