-- Add live location support to orders table
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS delivery_coordinates JSONB,
ADD COLUMN IF NOT EXISTS live_location BOOLEAN DEFAULT FALSE;

-- Create an index for better performance when querying live location orders
CREATE INDEX IF NOT EXISTS idx_orders_live_location ON orders(live_location) WHERE live_location = true;

-- Add a comment to explain the columns
COMMENT ON COLUMN orders.delivery_coordinates IS 'GPS coordinates for live location delivery as {"lat": number, "lng": number}';
COMMENT ON COLUMN orders.live_location IS 'True if customer is using live GPS location for delivery';