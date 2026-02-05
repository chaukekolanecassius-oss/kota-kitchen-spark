-- Create load shedding schedules table
CREATE TABLE public.load_shedding_schedules (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  start_datetime TIMESTAMP WITH TIME ZONE NOT NULL,
  end_datetime TIMESTAMP WITH TIME ZONE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  notes TEXT,
  CONSTRAINT valid_datetime_range CHECK (end_datetime > start_datetime)
);

-- Add is_load_shedding column to vendors table
ALTER TABLE public.vendors
ADD COLUMN IF NOT EXISTS is_load_shedding BOOLEAN DEFAULT false;

-- Enable RLS
ALTER TABLE public.load_shedding_schedules ENABLE ROW LEVEL SECURITY;

-- Admins can manage all schedules
CREATE POLICY "Admins can manage all load shedding schedules"
ON public.load_shedding_schedules
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Vendor owners can manage their schedules
CREATE POLICY "Vendor owners can manage their schedules"
ON public.load_shedding_schedules
FOR ALL
USING (has_vendor_role(auth.uid(), vendor_id, 'owner'::text) OR has_role(auth.uid(), 'admin'::app_role));

-- Anyone can view active schedules (for customer display)
CREATE POLICY "Anyone can view load shedding schedules"
ON public.load_shedding_schedules
FOR SELECT
USING (true);

-- Create index for efficient queries
CREATE INDEX idx_load_shedding_schedules_vendor_datetime 
ON public.load_shedding_schedules(vendor_id, start_datetime, end_datetime);

CREATE INDEX idx_load_shedding_schedules_active 
ON public.load_shedding_schedules(is_active, start_datetime, end_datetime);