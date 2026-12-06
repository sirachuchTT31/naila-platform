-- Approved runtime lifecycle grants. UPDATE/TRUNCATE/REFERENCES/TRIGGER remain denied.
grant insert, delete on invitation_registry to naila_runtime;
grant insert, delete on invitation_registry to naila_test_runtime;
