-- Create enum for reward types
CREATE TYPE public.reward_type AS ENUM ('percentage_discount', 'fixed_discount', 'free_item');

-- Create enum for reward status
CREATE TYPE public.reward_status AS ENUM ('active', 'used', 'expired');

-- Create rewards table (reward definitions created by admin)
CREATE TABLE public.rewards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reward_type reward_type NOT NULL,
    reward_value TEXT NOT NULL, -- e.g., "10", "20", "R5", "Free Kota"
    description TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_by UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT valid_expiry CHECK (expires_at > created_at)
);

-- Create reward_codes table (stores hashed codes)
CREATE TABLE public.reward_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reward_id UUID NOT NULL REFERENCES public.rewards(id) ON DELETE CASCADE,
    code_hash TEXT NOT NULL UNIQUE, -- SHA-256 hash of the actual code
    code_prefix TEXT NOT NULL, -- First 8 chars for display/lookup
    status reward_status NOT NULL DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    used_at TIMESTAMP WITH TIME ZONE,
    expired_at TIMESTAMP WITH TIME ZONE
);

-- Create reward_redemptions table (audit trail)
CREATE TABLE public.reward_redemptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reward_code_id UUID NOT NULL REFERENCES public.reward_codes(id) ON DELETE CASCADE,
    redeemed_by UUID NOT NULL, -- Store owner user_id
    vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
    device_fingerprint TEXT,
    ip_address TEXT,
    redeemed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create rate limiting table for code attempts
CREATE TABLE public.reward_code_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
    attempted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    was_successful BOOLEAN NOT NULL DEFAULT false
);

-- Create indexes for performance
CREATE INDEX idx_reward_codes_code_hash ON public.reward_codes(code_hash);
CREATE INDEX idx_reward_codes_code_prefix ON public.reward_codes(code_prefix);
CREATE INDEX idx_reward_codes_status ON public.reward_codes(status);
CREATE INDEX idx_rewards_customer_email ON public.rewards(customer_email);
CREATE INDEX idx_rewards_vendor_id ON public.rewards(vendor_id);
CREATE INDEX idx_reward_code_attempts_user_time ON public.reward_code_attempts(user_id, attempted_at);

-- Enable RLS
ALTER TABLE public.rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_code_attempts ENABLE ROW LEVEL SECURITY;

-- RLS Policies for rewards table
CREATE POLICY "Admins can manage all rewards"
ON public.rewards FOR ALL
USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Vendor owners can view their rewards"
ON public.rewards FOR SELECT
USING (is_vendor_staff(auth.uid(), vendor_id));

-- RLS Policies for reward_codes table
CREATE POLICY "Admins can manage all reward codes"
ON public.reward_codes FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM public.rewards r 
        WHERE r.id = reward_id 
        AND has_role(auth.uid(), 'admin')
    )
);

CREATE POLICY "Vendor staff can view their reward codes"
ON public.reward_codes FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.rewards r 
        WHERE r.id = reward_id 
        AND is_vendor_staff(auth.uid(), r.vendor_id)
    )
);

-- RLS Policies for reward_redemptions table
CREATE POLICY "Admins can view all redemptions"
ON public.reward_redemptions FOR SELECT
USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Vendor staff can view their redemptions"
ON public.reward_redemptions FOR SELECT
USING (is_vendor_staff(auth.uid(), vendor_id));

CREATE POLICY "Vendor staff can insert redemptions"
ON public.reward_redemptions FOR INSERT
WITH CHECK (is_vendor_staff(auth.uid(), vendor_id));

-- RLS Policies for rate limiting table
CREATE POLICY "Users can view their own attempts"
ON public.reward_code_attempts FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can insert attempts"
ON public.reward_code_attempts FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Function to automatically expire codes
CREATE OR REPLACE FUNCTION public.update_expired_reward_codes()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE public.reward_codes rc
    SET status = 'expired', expired_at = now()
    FROM public.rewards r
    WHERE rc.reward_id = r.id
    AND rc.status = 'active'
    AND r.expires_at <= now();
END;
$$;

-- Function to check rate limiting (max 5 attempts per 15 minutes)
CREATE OR REPLACE FUNCTION public.check_reward_rate_limit(_user_id UUID, _vendor_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    attempt_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO attempt_count
    FROM public.reward_code_attempts
    WHERE user_id = _user_id
    AND vendor_id = _vendor_id
    AND attempted_at > (now() - interval '15 minutes');
    
    RETURN attempt_count < 5;
END;
$$;