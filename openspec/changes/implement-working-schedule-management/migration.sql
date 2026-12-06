-- DRAFT ONLY: owner review artifact for implement-working-schedule-management.
-- Do not copy into packages/database/migrations or execute before schema approval.

-- Exclusion constraints on UUID/date ranges require btree_gist. Confirm that
-- enabling this trusted PostgreSQL extension is permitted in naila_db/naila_test.
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE work_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  name VARCHAR(160) NOT NULL,
  description VARCHAR(500),
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT work_schedules_organization_fk
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  CONSTRAINT work_schedules_id_organization_key UNIQUE (id, organization_id),
  CONSTRAINT work_schedules_status_check CHECK (status IN ('active', 'inactive'))
);

CREATE TABLE work_schedule_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  work_schedule_id UUID NOT NULL,
  timezone VARCHAR(64) NOT NULL,
  effective_from DATE NOT NULL,
  effective_to DATE,
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT work_schedule_versions_schedule_fk
    FOREIGN KEY (work_schedule_id, organization_id)
    REFERENCES work_schedules(id, organization_id) ON DELETE CASCADE,
  CONSTRAINT work_schedule_versions_period_check
    CHECK (effective_to IS NULL OR effective_to > effective_from),
  CONSTRAINT work_schedule_versions_id_organization_key UNIQUE (id, organization_id)
);

ALTER TABLE work_schedule_versions
  ADD CONSTRAINT work_schedule_versions_schedule_period_excl
  EXCLUDE USING gist (
    organization_id WITH =,
    work_schedule_id WITH =,
    daterange(effective_from, effective_to, '[)') WITH &&
  );

ALTER TABLE work_schedule_versions
  ADD CONSTRAINT work_schedule_versions_default_period_excl
  EXCLUDE USING gist (
    organization_id WITH =,
    daterange(effective_from, effective_to, '[)') WITH &&
  ) WHERE (is_default);

CREATE TABLE work_schedule_days (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  work_schedule_version_id UUID NOT NULL,
  day_of_week SMALLINT NOT NULL,
  is_working_day BOOLEAN NOT NULL,
  start_time TIME,
  end_time TIME,
  net_working_minutes INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT work_schedule_days_version_fk
    FOREIGN KEY (work_schedule_version_id, organization_id)
    REFERENCES work_schedule_versions(id, organization_id) ON DELETE CASCADE,
  CONSTRAINT work_schedule_days_day_check CHECK (day_of_week BETWEEN 1 AND 7),
  CONSTRAINT work_schedule_days_minutes_check CHECK (net_working_minutes >= 0),
  CONSTRAINT work_schedule_days_hours_check CHECK (
    (is_working_day AND start_time IS NOT NULL AND end_time IS NOT NULL AND end_time > start_time AND net_working_minutes > 0)
    OR
    (NOT is_working_day AND start_time IS NULL AND end_time IS NULL AND net_working_minutes = 0)
  ),
  CONSTRAINT work_schedule_days_id_organization_key UNIQUE (id, organization_id),
  CONSTRAINT work_schedule_days_version_day_key UNIQUE (work_schedule_version_id, day_of_week)
);

CREATE TABLE work_schedule_breaks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  work_schedule_day_id UUID NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  CONSTRAINT work_schedule_breaks_day_fk
    FOREIGN KEY (work_schedule_day_id, organization_id)
    REFERENCES work_schedule_days(id, organization_id) ON DELETE CASCADE,
  CONSTRAINT work_schedule_breaks_period_check CHECK (end_time > start_time)
);

CREATE INDEX work_schedule_breaks_day_start_idx
  ON work_schedule_breaks (organization_id, work_schedule_day_id, start_time);

CREATE TABLE employee_schedule_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  employee_id UUID NOT NULL,
  work_schedule_id UUID NOT NULL,
  effective_from DATE NOT NULL,
  effective_to DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT employee_schedule_assignments_employee_fk
    FOREIGN KEY (employee_id, organization_id) REFERENCES employees(id, organization_id) ON DELETE CASCADE,
  CONSTRAINT employee_schedule_assignments_schedule_fk
    FOREIGN KEY (work_schedule_id, organization_id) REFERENCES work_schedules(id, organization_id) ON DELETE RESTRICT,
  CONSTRAINT employee_schedule_assignments_period_check
    CHECK (effective_to IS NULL OR effective_to > effective_from)
);

ALTER TABLE employee_schedule_assignments
  ADD CONSTRAINT employee_schedule_assignments_employee_period_excl
  EXCLUDE USING gist (
    organization_id WITH =,
    employee_id WITH =,
    daterange(effective_from, effective_to, '[)') WITH &&
  );

CREATE INDEX work_schedule_versions_resolution_idx
  ON work_schedule_versions (organization_id, effective_from, effective_to);
CREATE INDEX work_schedule_versions_schedule_idx
  ON work_schedule_versions (organization_id, work_schedule_id, effective_from);
CREATE INDEX employee_schedule_assignments_employee_idx
  ON employee_schedule_assignments (organization_id, employee_id, effective_from DESC);
CREATE INDEX employee_schedule_assignments_schedule_idx
  ON employee_schedule_assignments (organization_id, work_schedule_id);

-- Draft review requirements still to be added to the executable migration:
-- * RLS enable/force and tenant policies for all five tables.
-- * Runtime DML grants without UPDATE/DELETE on published version content.
-- * A trigger that permits only a controlled effective_to closure and rejects
--   changes to timezone, dates, default flag, days or breaks after publication.
-- * Transaction-local advisory locks for organization default changes and
--   employee assignment changes.
-- * Application transaction checks for break containment, non-overlap,
--   working-day membership and positive net minutes.
