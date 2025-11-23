-- Update the default delivery fee per person to R8
ALTER TABLE delivery_groups 
ALTER COLUMN delivery_fee_per_person SET DEFAULT 8.00;