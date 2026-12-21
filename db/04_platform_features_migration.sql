-- =====================================================================
-- Platform features migration (idempotent)
-- Adds bike catalog metadata (model, type, rate, image, description)
-- and scheduled booking timestamps on rentals without breaking existing
-- Milestone 2/3 schemas.
-- =====================================================================

ALTER TABLE bikes ADD COLUMN IF NOT EXISTS model_name VARCHAR(120) NOT NULL DEFAULT 'City Cruiser';
ALTER TABLE bikes ADD COLUMN IF NOT EXISTS bike_type VARCHAR(40) NOT NULL DEFAULT 'city';
ALTER TABLE bikes ADD COLUMN IF NOT EXISTS hourly_rate NUMERIC(10,2) NOT NULL DEFAULT 25.00;
ALTER TABLE bikes ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE bikes ADD COLUMN IF NOT EXISTS description TEXT;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_bike_type') THEN
    ALTER TABLE bikes ADD CONSTRAINT chk_bike_type CHECK (bike_type IN ('city', 'electric', 'mountain', 'hybrid'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_bike_hourly_rate') THEN
    ALTER TABLE bikes ADD CONSTRAINT chk_bike_hourly_rate CHECK (hourly_rate >= 0);
  END IF;
END $$;

ALTER TABLE rentals ADD COLUMN IF NOT EXISTS scheduled_start TIMESTAMPTZ;
ALTER TABLE rentals ADD COLUMN IF NOT EXISTS scheduled_end TIMESTAMPTZ;

-- Enrich sample bikes with distinct models, types, rates, descriptions, and images
UPDATE bikes SET
  model_name = 'VoltEdge Pro E-Bike',
  bike_type = 'electric',
  hourly_rate = 35.00,
  image_url = 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?auto=format&fit=crop&w=900&q=80',
  description = 'Pedal-assist urban electric bike with 65 km range, integrated GPS lock, and hydraulic disc brakes.'
WHERE qr_code = 'QR-BIKE-0001' AND image_url IS NULL;

UPDATE bikes SET
  model_name = 'Nile Cruiser Classic',
  bike_type = 'city',
  hourly_rate = 20.00,
  image_url = 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=900&q=80',
  description = 'Lightweight step-through city commuter with 7-speed Shimano drivetrain and front cargo basket.'
WHERE qr_code = 'QR-BIKE-0002' AND image_url IS NULL;

UPDATE bikes SET
  model_name = 'AeroSwift Hybrid X',
  bike_type = 'hybrid',
  hourly_rate = 28.00,
  image_url = 'https://images.unsplash.com/photo-1532298229144-0ec0c57515c7?auto=format&fit=crop&w=900&q=80',
  description = 'Fast, agile hybrid frame built for paved boulevards and campus commutes.'
WHERE qr_code = 'QR-BIKE-0003' AND image_url IS NULL;

UPDATE bikes SET
  model_name = 'TerraTrail MTB 29',
  bike_type = 'mountain',
  hourly_rate = 30.00,
  image_url = 'https://images.unsplash.com/photo-1576435728678-68d0fbf94e91?auto=format&fit=crop&w=900&q=80',
  description = 'Rugged front-suspension mountain bike with puncture-resistant tires for all-terrain rides.'
WHERE qr_code = 'QR-BIKE-0004' AND image_url IS NULL;

UPDATE bikes SET
  model_name = 'MetroSpark E-Compact',
  bike_type = 'electric',
  hourly_rate = 32.00,
  image_url = 'https://images.unsplash.com/photo-1507035895480-2b3156c31fc8?auto=format&fit=crop&w=900&q=80',
  description = 'Compact electric commuter with regenerative braking and smart QR lock.'
WHERE qr_code = 'QR-BIKE-0005' AND image_url IS NULL;

UPDATE bikes SET
  model_name = 'UrbanGlide 7S',
  bike_type = 'city',
  hourly_rate = 22.00,
  image_url = 'https://images.unsplash.com/photo-1511994298241-608e28f14fde?auto=format&fit=crop&w=900&q=80',
  description = 'Smooth upright commuter bike with LED safety lighting and ergonomic saddle.'
WHERE qr_code = 'QR-BIKE-0006' AND image_url IS NULL;
