-- Add player_id column to orders table to store OneSignal player ID
ALTER TABLE public.orders
ADD COLUMN player_id TEXT;