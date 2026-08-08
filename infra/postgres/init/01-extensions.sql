-- Runs once, on first initialization of the local Postgres volume.

-- pgcrypto backs application-level column encryption for the few fields that
-- must be stored encrypted at rest (Project.md §1, Phase 0.6).
--
-- Note on key management: in staging/production the data encryption key is a
-- KMS-wrapped envelope key held by the application, NOT a passphrase stored in
-- the database. pgcrypto here provides the primitives; it does not provide key
-- custody. Do not adopt pgp_sym_encrypt with a literal passphrase.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Deterministic UUID generation for primary keys.
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Case-insensitive text, used for email uniqueness in Phase 1.
CREATE EXTENSION IF NOT EXISTS citext;
