-- Drop the restrictive policy and recreate as PERMISSIVE
DROP POLICY IF EXISTS "Authorized users can update orders" ON public.orders;

CREATE POLICY "Authorized users can update orders" 
ON public.orders 
AS PERMISSIVE
FOR UPDATE
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role) 
  OR is_vendor_staff(auth.uid(), vendor_id)
  OR auth.uid() = user_id
);