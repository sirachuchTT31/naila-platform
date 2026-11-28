-- Additive session-idle tracking. Existing sessions are backfilled from creation time.
alter table auth_sessions add column if not exists last_activity_at timestamptz;
update auth_sessions set last_activity_at = created_at where last_activity_at is null;
alter table auth_sessions alter column last_activity_at set default now();
alter table auth_sessions alter column last_activity_at set not null;
create index if not exists idx_sessions_user_status_activity on auth_sessions(user_id, status, last_activity_at);
