-- Execute once per tenant through the DDL role after resolving a registry-issued prefix.
-- Replace only {{PREFIX}} with a server-generated, validated identifier. Never accept it from a client.
create table if not exists "{{PREFIX}}_departments" (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null, name varchar(160) not null,
  status varchar(20) not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(organization_id,name)
);
create table if not exists "{{PREFIX}}_employees" (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null, department_id uuid,
  membership_id uuid, employee_code varchar(64) not null, display_name varchar(160) not null,
  status varchar(20) not null default 'active' check (status in ('active','inactive','terminated')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(organization_id,employee_code),
  foreign key (membership_id, organization_id) references organization_memberships(id, organization_id) on delete set null
);
create table if not exists "{{PREFIX}}_employee_invitations" (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null, token_hash varchar(128) not null unique,
  employee_id uuid, expires_at timestamptz not null, accepted_at timestamptz, created_at timestamptz not null default now(),
  check (expires_at > created_at)
);
create table if not exists "{{PREFIX}}_audit_logs" (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null, membership_id uuid,
  action varchar(120) not null, subject_type varchar(80) not null, subject_id varchar(100), metadata jsonb,
  created_at timestamptz not null default now(),
  foreign key (membership_id, organization_id) references organization_memberships(id, organization_id) on delete set null
);
create index if not exists "{{PREFIX}}_departments_org_status" on "{{PREFIX}}_departments"(organization_id,status);
create index if not exists "{{PREFIX}}_employees_org_status" on "{{PREFIX}}_employees"(organization_id,status);
create index if not exists "{{PREFIX}}_employees_membership" on "{{PREFIX}}_employees"(membership_id);
create index if not exists "{{PREFIX}}_employee_invitations_org_expiry" on "{{PREFIX}}_employee_invitations"(organization_id,expires_at);
create index if not exists "{{PREFIX}}_audit_org_time" on "{{PREFIX}}_audit_logs"(organization_id,created_at);
create index if not exists "{{PREFIX}}_audit_membership_time" on "{{PREFIX}}_audit_logs"(membership_id,created_at);
