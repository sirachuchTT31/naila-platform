-- Additive Employee Invitation lifecycle metadata. Run with the validated migration role.
begin;

alter table employee_invitations add column if not exists status varchar(20) not null default 'pending';
alter table employee_invitations add column if not exists revoked_at timestamptz;
alter table employee_invitations add column if not exists created_by_membership_id uuid;

update employee_invitations
set status = case
  when accepted_at is not null then 'accepted'
  when expires_at < now() then 'expired'
  else 'pending'
end
where status = 'pending';

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'employee_invitations_creator_org_fk') then
    alter table employee_invitations add constraint employee_invitations_creator_org_fk
      foreign key (created_by_membership_id, organization_id)
      references organization_memberships (id, organization_id) on delete set null;
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'employee_invitations_status_check') then
    alter table employee_invitations add constraint employee_invitations_status_check
      check (status in ('pending', 'accepted', 'expired', 'revoked'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'employee_invitations_lifecycle_check') then
    alter table employee_invitations add constraint employee_invitations_lifecycle_check
      check (
        (status = 'accepted' and accepted_at is not null and revoked_at is null)
        or (status in ('pending', 'expired') and accepted_at is null and revoked_at is null)
        or (status = 'revoked' and accepted_at is null and revoked_at is not null)
      );
  end if;
end $$;

do $$ begin
  if exists (
    select 1 from employee_invitations
    where status = 'pending' and employee_id is not null
    group by organization_id, employee_id having count(*) > 1
  ) then
    raise exception 'duplicate pending employee invitations require owner review';
  end if;
end $$;

create unique index if not exists employee_invitations_one_pending_idx
  on employee_invitations (organization_id, employee_id)
  where status = 'pending' and employee_id is not null;

create index if not exists employee_invitations_token_status_idx
  on employee_invitations (token_hash, status);

commit;
