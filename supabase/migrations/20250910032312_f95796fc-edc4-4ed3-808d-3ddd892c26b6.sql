-- Add policy to allow admins to delete orders
CREATE POLICY "Admins can delete orders" ON public.orders
  FOR DELETE
  USING (has_role(auth.uid(), 'admin'::app_role));