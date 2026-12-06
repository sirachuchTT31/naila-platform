-- Additive employee lifecycle marker. Existing status and unique employee codes remain unchanged.
alter table employees add column if not exists deleted_at timestamptz;
