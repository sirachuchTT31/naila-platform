create table if not exists organizations (
  id uuid primary key default gen_random_uuid(),
  slug varchar(64) not null unique,
  name varchar(160) not null,
  status varchar(20) not null default 'active' check (status in ('active','inactive','provisioning')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists tenant_registry (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null unique references organizations(id) on delete restrict,
  table_prefix varchar(32) not null unique check (table_prefix ~ '^org_[a-z0-9_]{1,26}$'),
  status varchar(20) not null default 'provisioning' check (status in ('provisioning','active','failed','suspended')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists schema_versions (key varchar(80) primary key, version integer not null default 0 check (version >= 0), description varchar(255) not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists tenant_migrations (tenant_id uuid not null references tenant_registry(id) on delete cascade, version integer not null check (version >= 0), status varchar(20) not null default 'pending' check (status in ('pending','running','applied','failed')), applied_at timestamptz, error_message varchar(500), primary key (tenant_id, version));
create table if not exists tenant_provisioning_logs (id uuid primary key default gen_random_uuid(), tenant_id uuid references tenant_registry(id) on delete set null, organization_id uuid not null references organizations(id) on delete cascade, attempt integer not null check (attempt > 0), status varchar(20) not null check (status in ('started','succeeded','failed')), error_message varchar(500), created_at timestamptz not null default now(), unique (organization_id, attempt));
create table if not exists users (id uuid primary key default gen_random_uuid(), status varchar(20) not null default 'active' check (status in ('active','disabled','pending')), created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists user_identities (id uuid primary key default gen_random_uuid(), user_id uuid not null references users(id) on delete cascade, provider varchar(40) not null, provider_subject varchar(255) not null, verified_at timestamptz not null, created_at timestamptz not null default now(), unique(provider, provider_subject));
create table if not exists user_credentials (id uuid primary key default gen_random_uuid(), user_id uuid not null unique references users(id) on delete cascade, password_hash varchar(255) not null, status varchar(20) not null default 'active' check (status in ('active','revoked')), changed_at timestamptz not null default now());
create table if not exists auth_sessions (id uuid primary key default gen_random_uuid(), user_id uuid not null references users(id) on delete cascade, token_hash varchar(128) not null unique, status varchar(20) not null default 'active' check (status in ('active','revoked','expired')), expires_at timestamptz not null, revoked_at timestamptz, created_at timestamptz not null default now());
create table if not exists auth_refresh_tokens (id uuid primary key default gen_random_uuid(), session_id uuid not null references auth_sessions(id) on delete cascade, token_hash varchar(128) not null unique, family_id uuid not null, status varchar(20) not null default 'active' check (status in ('active','used','revoked','expired')), expires_at timestamptz not null, used_at timestamptz, revoked_at timestamptz, created_at timestamptz not null default now());
create table if not exists auth_verification_tokens (id uuid primary key default gen_random_uuid(), user_id uuid references users(id) on delete cascade, token_hash varchar(128) not null unique, purpose varchar(30) not null check (purpose in ('email_verification','password_reset')), expires_at timestamptz not null, consumed_at timestamptz, created_at timestamptz not null default now());
create table if not exists auth_security_events (id uuid primary key default gen_random_uuid(), user_id uuid references users(id) on delete set null, event_type varchar(60) not null, outcome varchar(20) not null check (outcome in ('success','failure','blocked')), ip_hash varchar(128), user_agent varchar(512), metadata jsonb, created_at timestamptz not null default now());
create table if not exists roles (id uuid primary key default gen_random_uuid(), key varchar(64) not null unique, description varchar(255) not null, system boolean not null default true);
create table if not exists permissions (id uuid primary key default gen_random_uuid(), key varchar(100) not null unique, description varchar(255) not null);
create table if not exists role_permissions (role_id uuid not null references roles(id) on delete cascade, permission_id uuid not null references permissions(id) on delete cascade, primary key(role_id, permission_id));
create table if not exists organization_memberships (id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations(id) on delete cascade, user_id uuid not null references users(id) on delete cascade, status varchar(20) not null default 'active' check (status in ('invited','active','suspended','revoked')), created_at timestamptz not null default now(), unique(organization_id,user_id), unique(id,organization_id));
create table if not exists membership_roles (membership_id uuid not null references organization_memberships(id) on delete cascade, role_id uuid not null references roles(id) on delete cascade, primary key(membership_id,role_id));

create index if not exists idx_tenant_registry_status on tenant_registry(status);
create index if not exists idx_tenant_migrations_status on tenant_migrations(tenant_id,status);
create index if not exists idx_provisioning_org_time on tenant_provisioning_logs(organization_id,created_at);
create index if not exists idx_identity_user on user_identities(user_id);
create index if not exists idx_sessions_user_status_expiry on auth_sessions(user_id,status,expires_at);
create index if not exists idx_refresh_session_status on auth_refresh_tokens(session_id,status);
create index if not exists idx_refresh_family_status on auth_refresh_tokens(family_id,status);
create index if not exists idx_verification_user_purpose_expiry on auth_verification_tokens(user_id,purpose,expires_at);
create index if not exists idx_security_user_time on auth_security_events(user_id,created_at);
create index if not exists idx_security_event_time on auth_security_events(event_type,created_at);
