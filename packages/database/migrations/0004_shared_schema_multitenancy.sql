-- Shared-schema multitenancy foundation. Execute with the dedicated migration role.
-- The runner must set naila.runtime_role to the validated environment-specific runtime role.

create table if not exists departments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name varchar(160) not null,
  status varchar(20) not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, organization_id),
  unique (organization_id, name)
);

create table if not exists employees (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  department_id uuid,
  membership_id uuid,
  employee_code varchar(64) not null,
  display_name varchar(160) not null,
  status varchar(20) not null default 'active' check (status in ('active','inactive','terminated')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, organization_id),
  unique (organization_id, employee_code),
  foreign key (department_id, organization_id) references departments(id, organization_id) on delete set null,
  foreign key (membership_id, organization_id) references organization_memberships(id, organization_id) on delete set null
);

create table if not exists employee_invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  token_hash varchar(128) not null unique,
  employee_id uuid,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (employee_id, organization_id) references employees(id, organization_id) on delete cascade,
  check (expires_at > created_at)
);

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  membership_id uuid,
  action varchar(120) not null,
  subject_type varchar(80) not null,
  subject_id varchar(100),
  metadata jsonb,
  created_at timestamptz not null default now(),
  foreign key (membership_id, organization_id) references organization_memberships(id, organization_id) on delete set null
);

create index if not exists idx_departments_org_status on departments(organization_id, status);
create index if not exists idx_employees_org_status on employees(organization_id, status);
create index if not exists idx_employees_membership on employees(membership_id);
create index if not exists idx_employee_invitations_org_expiry on employee_invitations(organization_id, expires_at);
create index if not exists idx_audit_logs_org_time on audit_logs(organization_id, created_at);
create index if not exists idx_audit_logs_membership_time on audit_logs(membership_id, created_at);

alter table departments enable row level security;
alter table departments force row level security;
alter table employees enable row level security;
alter table employees force row level security;
alter table employee_invitations enable row level security;
alter table employee_invitations force row level security;
alter table audit_logs enable row level security;
alter table audit_logs force row level security;

drop policy if exists departments_tenant_isolation on departments;
create policy departments_tenant_isolation on departments using (organization_id::text = current_setting('app.current_organization_id', true)) with check (organization_id::text = current_setting('app.current_organization_id', true));
drop policy if exists employees_tenant_isolation on employees;
create policy employees_tenant_isolation on employees using (organization_id::text = current_setting('app.current_organization_id', true)) with check (organization_id::text = current_setting('app.current_organization_id', true));
drop policy if exists employee_invitations_tenant_isolation on employee_invitations;
create policy employee_invitations_tenant_isolation on employee_invitations using (organization_id::text = current_setting('app.current_organization_id', true)) with check (organization_id::text = current_setting('app.current_organization_id', true));
drop policy if exists audit_logs_tenant_isolation on audit_logs;
create policy audit_logs_tenant_isolation on audit_logs using (organization_id::text = current_setting('app.current_organization_id', true)) with check (organization_id::text = current_setting('app.current_organization_id', true));

do $$
declare runtime_role name := current_setting('naila.runtime_role', true);
begin
  if runtime_role is null or runtime_role !~ '^[a-z][a-z0-9_]{0,62}$' then
    raise exception 'validated runtime role is required';
  end if;
  execute format('grant select, insert, update, delete on departments, employees, employee_invitations, audit_logs to %I', runtime_role);
end $$;
