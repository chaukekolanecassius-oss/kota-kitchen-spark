ALTER TABLE public.vendors
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'vendors_latitude_check'
  ) THEN
    ALTER TABLE public.vendors
      ADD CONSTRAINT vendors_latitude_check
      CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'vendors_longitude_check'
  ) THEN
    ALTER TABLE public.vendors
      ADD CONSTRAINT vendors_longitude_check
      CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180));
  END IF;
END $$;

COMMENT ON COLUMN public.vendors.latitude IS 'Latitude of the store used for distance and nearest-store calculations.';
COMMENT ON COLUMN public.vendors.longitude IS 'Longitude of the store used for distance and nearest-store calculations.';