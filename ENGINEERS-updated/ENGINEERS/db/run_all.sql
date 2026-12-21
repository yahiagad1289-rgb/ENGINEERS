-- Usage:  psql "$DATABASE_URL" -f db/run_all.sql      (run from the project root)
-- WARNING: 01_schema.sql DROPS and recreates every table. Use it on an empty/dev database only.
\set ON_ERROR_STOP on
\i db/01_schema.sql
\i db/02_sample_data.sql
\i db/03_milestone3_migration.sql
