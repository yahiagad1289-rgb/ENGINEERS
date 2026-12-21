-- =====================================================================
-- Milestone 3 migration - run AFTER 01_schema.sql (and optionally 02_sample_data.sql)
-- Adds everything the REST API needs that the Milestone 2 ERD did not have.
-- Safe to run more than once (idempotent).
--   psql "$DATABASE_URL" -f db/03_milestone3_migration.sql
-- =====================================================================

-- Users: phone number (PATCH /api/users/me)
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(30);

-- Stations: capacity (needed for "station full" -> 409 when a bike is returned)
ALTER TABLE docking_stations ADD COLUMN IF NOT EXISTS capacity INTEGER NOT NULL DEFAULT 10;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_station_capacity') THEN
    ALTER TABLE docking_stations ADD CONSTRAINT chk_station_capacity CHECK (capacity > 0);
  END IF;
END $$;

-- Bikes: live GPS + lock state (POST/GET /api/bikes/:id/location, unlock)
ALTER TABLE bikes ADD COLUMN IF NOT EXISTS lat NUMERIC(9,6);
ALTER TABLE bikes ADD COLUMN IF NOT EXISTS lng NUMERIC(9,6);
ALTER TABLE bikes ADD COLUMN IF NOT EXISTS location_updated_at TIMESTAMPTZ;
ALTER TABLE bikes ADD COLUMN IF NOT EXISTS lock_state VARCHAR(10) NOT NULL DEFAULT 'LOCKED';

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_bike_lock_state') THEN
    ALTER TABLE bikes ADD CONSTRAINT chk_bike_lock_state CHECK (lock_state IN ('LOCKED', 'UNLOCKED'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_bike_lat') THEN
    ALTER TABLE bikes ADD CONSTRAINT chk_bike_lat CHECK (lat IS NULL OR lat BETWEEN -90 AND 90);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_bike_lng') THEN
    ALTER TABLE bikes ADD CONSTRAINT chk_bike_lng CHECK (lng IS NULL OR lng BETWEEN -180 AND 180);
  END IF;
END $$;

-- Bikes that are already out on a ride in the sample data must be UNLOCKED
UPDATE bikes SET lock_state = 'UNLOCKED' WHERE bike_status = 'rented' AND lock_state = 'LOCKED';

-- Rentals: ride statistics calculated when a rental ends
ALTER TABLE rentals ADD COLUMN IF NOT EXISTS distance_km     NUMERIC(8,2);
ALTER TABLE rentals ADD COLUMN IF NOT EXISTS co2_saved_kg    NUMERIC(8,3);
ALTER TABLE rentals ADD COLUMN IF NOT EXISTS calories_burned NUMERIC(8,1);

-- Database-level guarantees behind the "unlock" business rules
CREATE UNIQUE INDEX IF NOT EXISTS uq_one_active_rental_per_rider ON rentals(rider_id) WHERE rental_status = 'active';
CREATE UNIQUE INDEX IF NOT EXISTS uq_one_active_rental_per_bike  ON rentals(bike_id)  WHERE rental_status = 'active';

-- QR codes generated for every new bike (POST /api/bikes)
CREATE TABLE IF NOT EXISTS qr_codes (
    qr_id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    bike_id         BIGINT      NOT NULL UNIQUE,
    payload         TEXT        NOT NULL UNIQUE,   -- same value as bikes.qr_code
    image_data_url  TEXT        NOT NULL,          -- PNG as a data: URL
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_qr_bike FOREIGN KEY (bike_id) REFERENCES bikes(bike_id) ON DELETE CASCADE
);
