-- Run once in pgAdmin. Agree the rentals columns with Person 6 first.
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(20);
ALTER TABLE rentals ADD COLUMN IF NOT EXISTS distance_km NUMERIC;
ALTER TABLE rentals ADD COLUMN IF NOT EXISTS co2_saved_g NUMERIC;
ALTER TABLE rentals ADD COLUMN IF NOT EXISTS calories_burned NUMERIC;
