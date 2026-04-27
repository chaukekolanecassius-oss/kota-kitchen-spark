DO $$
BEGIN
  PERFORM cron.unschedule('remove-inactive-vendors-daily');
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

SELECT cron.schedule(
  'remove-inactive-vendors-daily',
  '0 3 * * *',
  $$
  SELECT net.http_post(
    url := 'https://estbnatlhmhfgxhzmatw.supabase.co/functions/v1/remove-inactive-vendors',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVzdGJuYXRsaG1oZmd4aHptYXR3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI4NjE5NDcsImV4cCI6MjA3ODQzNzk0N30.3zNDh9xVKJ1aH78AAIfpt7jV0zJetsQubbOy6VG0Mw0"}'::jsonb,
    body := concat('{"time": "', now(), '"}')::jsonb
  );
  $$
);