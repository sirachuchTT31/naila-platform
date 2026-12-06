-- Additive Employee Management fields. Run with the validated migration role.
begin;

alter table employees add column if not exists first_name varchar(100);
alter table employees add column if not exists last_name varchar(100);
alter table employees add column if not exists email varchar(320);
alter table employees add column if not exists job_title varchar(160);
alter table employees add column if not exists employment_start_date date;
alter table employees add column if not exists employment_end_date date;
alter table employees alter column display_name drop not null;

do $$ begin
  alter table employees add constraint employees_email_format_check
    check (email is null or position('@' in email) > 1);
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table employees add constraint employees_employment_dates_check
    check (employment_end_date is null or employment_start_date is null or employment_end_date >= employment_start_date);
exception when duplicate_object then null;
end $$;

create index if not exists employees_org_email_idx on employees (organization_id, email) where email is not null;

commit;
