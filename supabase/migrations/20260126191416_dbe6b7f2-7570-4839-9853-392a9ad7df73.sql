-- Create account status enum
CREATE TYPE public.account_status AS ENUM ('active', 'suspended', 'banned', 'blocked');

-- Create user_account_status table to track account states
CREATE TABLE public.user_account_status (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE,
    status account_status NOT NULL DEFAULT 'active',
    reason TEXT,
    suspended_until TIMESTAMP WITH TIME ZONE,
    action_by UUID,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.user_account_status ENABLE ROW LEVEL SECURITY;

-- Admins can view all account statuses
CREATE POLICY "Admins can view all account statuses"
ON public.user_account_status
FOR SELECT
USING (has_role(auth.uid(), 'admin'));

-- Admins can insert account statuses
CREATE POLICY "Admins can insert account statuses"
ON public.user_account_status
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'));

-- Admins can update account statuses
CREATE POLICY "Admins can update account statuses"
ON public.user_account_status
FOR UPDATE
USING (has_role(auth.uid(), 'admin'));

-- Users can view their own status
CREATE POLICY "Users can view their own status"
ON public.user_account_status
FOR SELECT
USING (auth.uid() = user_id);

-- Create trigger for updated_at
CREATE TRIGGER update_user_account_status_updated_at
BEFORE UPDATE ON public.user_account_status
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();