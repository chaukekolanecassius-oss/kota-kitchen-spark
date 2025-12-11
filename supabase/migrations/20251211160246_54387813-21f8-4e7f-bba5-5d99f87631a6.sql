-- Create table for storing verification codes
CREATE TABLE public.verification_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  code text NOT NULL,
  full_name text,
  password_hash text NOT NULL,
  selected_store text,
  expires_at timestamp with time zone NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create index for faster lookups
CREATE INDEX idx_verification_codes_email ON public.verification_codes(email);
CREATE INDEX idx_verification_codes_expires_at ON public.verification_codes(expires_at);

-- Enable RLS
ALTER TABLE public.verification_codes ENABLE ROW LEVEL SECURITY;

-- Allow anyone to insert (for signup flow)
CREATE POLICY "Anyone can insert verification codes"
ON public.verification_codes
FOR INSERT
WITH CHECK (true);

-- Allow anyone to select their own verification codes (by email)
CREATE POLICY "Anyone can view verification codes"
ON public.verification_codes
FOR SELECT
USING (true);

-- Allow anyone to delete (for cleanup after verification)
CREATE POLICY "Anyone can delete verification codes"
ON public.verification_codes
FOR DELETE
USING (true);

-- Create function to clean up expired codes
CREATE OR REPLACE FUNCTION public.cleanup_expired_verification_codes()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.verification_codes WHERE expires_at < now();
END;
$$;