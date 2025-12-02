-- Drop the conflicting restrictive UPDATE policies
DROP POLICY IF EXISTS "Admins can update any order" ON public.orders;
DROP POLICY IF EXISTS "Vendor staff can update their vendor orders" ON public.orders;

-- Create a single PERMISSIVE UPDATE policy that allows either admins or vendor staff
CREATE POLICY "Authorized users can update orders" 
ON public.orders 
FOR UPDATE 
USING (
  has_role(auth.uid(), 'admin'::app_role) 
  OR is_vendor_staff(auth.uid(), vendor_id)
  OR auth.uid() = user_id
);