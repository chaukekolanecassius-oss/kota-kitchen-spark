-- Create pending_payments table for PayFast payment tracking
CREATE TABLE public.pending_payments (
  id UUID NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  order_data JSONB NOT NULL,
  amount NUMERIC(10,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  order_id UUID REFERENCES public.orders(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.pending_payments ENABLE ROW LEVEL SECURITY;

-- Users can view their own pending payments
CREATE POLICY "Users can view their own pending payments"
ON public.pending_payments
FOR SELECT
USING (auth.uid() = user_id);

-- Users can create their own pending payments
CREATE POLICY "Users can create their own pending payments"
ON public.pending_payments
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Add updated_at trigger
CREATE TRIGGER update_pending_payments_updated_at
BEFORE UPDATE ON public.pending_payments
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Allow service role to update (for webhook)
CREATE POLICY "Service role can update pending payments"
ON public.pending_payments
FOR UPDATE
USING (true)
WITH CHECK (true);