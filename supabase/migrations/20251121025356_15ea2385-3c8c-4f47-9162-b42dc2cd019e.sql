-- Add OneSignal player ID to profiles table for push notifications
ALTER TABLE public.profiles
ADD COLUMN onesignal_player_id TEXT;

-- Create index for faster lookups by player ID
CREATE INDEX idx_profiles_onesignal_player_id ON public.profiles(onesignal_player_id);