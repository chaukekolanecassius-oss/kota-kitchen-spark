-- Allow users to view rewards that are addressed to their email
CREATE POLICY "Users can view their own rewards"
ON public.rewards
FOR SELECT
USING (
  customer_email = LOWER((SELECT email FROM public.profiles WHERE user_id = auth.uid()))
);

-- Allow users to view reward codes for their rewards
CREATE POLICY "Users can view their own reward codes"
ON public.reward_codes
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.rewards r
    WHERE r.id = reward_codes.reward_id
    AND r.customer_email = LOWER((SELECT email FROM public.profiles WHERE user_id = auth.uid()))
  )
);