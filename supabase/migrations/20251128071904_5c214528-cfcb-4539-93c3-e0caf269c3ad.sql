-- Drop the existing check constraint and add a new one with the correct values
ALTER TABLE public.vendors DROP CONSTRAINT IF EXISTS vendors_status_check;

-- Add new check constraint that allows pending, approved, disabled, and active (for backwards compatibility)
ALTER TABLE public.vendors ADD CONSTRAINT vendors_status_check 
CHECK (status IN ('pending', 'approved', 'disabled', 'active'));