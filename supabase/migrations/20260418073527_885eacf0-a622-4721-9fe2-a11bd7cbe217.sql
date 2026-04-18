-- Track whether the business owner has claimed their business credentials
-- (i.e. set a new email + password after their business was approved)
ALTER TABLE public.vendors
ADD COLUMN IF NOT EXISTS business_credentials_claimed boolean NOT NULL DEFAULT false;

-- Allow vendor owners to see their own pending vendor row by email match
-- (existing policies only let them see approved vendors or as admin)
CREATE POLICY "Owners can view their pending vendor by email"
ON public.vendors
FOR SELECT
TO authenticated
USING (
  LOWER(email) = LOWER((
    SELECT profiles.email
    FROM public.profiles
    WHERE profiles.user_id = auth.uid()
  ))
);

-- Allow the owner (matched by email) to update business_credentials_claimed
-- on their own vendor row even before vendor_roles is wired up.
CREATE POLICY "Owners can claim their business credentials"
ON public.vendors
FOR UPDATE
TO authenticated
USING (
  LOWER(email) = LOWER((
    SELECT profiles.email
    FROM public.profiles
    WHERE profiles.user_id = auth.uid()
  ))
)
WITH CHECK (
  LOWER(email) = LOWER((
    SELECT profiles.email
    FROM public.profiles
    WHERE profiles.user_id = auth.uid()
  ))
);