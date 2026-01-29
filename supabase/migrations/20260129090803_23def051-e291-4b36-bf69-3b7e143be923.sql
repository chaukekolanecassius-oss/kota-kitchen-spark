-- Add EFT bank details columns to vendors table
ALTER TABLE public.vendors
ADD COLUMN IF NOT EXISTS eft_bank_name text,
ADD COLUMN IF NOT EXISTS eft_account_name text,
ADD COLUMN IF NOT EXISTS eft_account_number text,
ADD COLUMN IF NOT EXISTS eft_branch_code text;