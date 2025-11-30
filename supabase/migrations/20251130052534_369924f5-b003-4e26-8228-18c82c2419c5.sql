-- Drop the existing restrictive update policy
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;

-- Create a PERMISSIVE update policy (default is permissive)
CREATE POLICY "Users can update their own profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);