-- Create call_logs table to track all VAPI calls
CREATE TABLE public.call_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  user_id UUID NOT NULL,
  vapi_call_id TEXT,
  phone_number TEXT NOT NULL,
  call_status TEXT DEFAULT 'initiated',
  language_preference TEXT,
  collected_data JSONB,
  recording_url TEXT,
  call_duration INTEGER,
  transcript TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.call_logs ENABLE ROW LEVEL SECURITY;

-- Admins can view all call logs
CREATE POLICY "Admins can view all call logs"
ON public.call_logs
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Users can view their own call logs
CREATE POLICY "Users can view their own call logs"
ON public.call_logs
FOR SELECT
USING (auth.uid() = user_id);

-- System can insert call logs
CREATE POLICY "System can insert call logs"
ON public.call_logs
FOR INSERT
WITH CHECK (true);

-- System can update call logs
CREATE POLICY "System can update call logs"
ON public.call_logs
FOR UPDATE
USING (true);

-- Add trigger for updated_at
CREATE TRIGGER update_call_logs_updated_at
BEFORE UPDATE ON public.call_logs
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();