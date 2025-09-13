-- Enable realtime for orders table
ALTER TABLE public.orders REPLICA IDENTITY FULL;

-- Add orders table to realtime publication
SELECT *
FROM pg_publication_tables
WHERE pubname = 'supabase_realtime';