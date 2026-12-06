-- Additive Department Management foundation. Run with the validated migration role.
begin;

alter table departments add column if not exists code varchar(64);
alter table departments add column if not exists description varchar(500);

with ranked as (
  select id,
    row_number() over (partition by organization_id order by created_at, id) as sequence
  from departments
  where code is null
)
update departments d
set code = 'DEP-' || lpad(ranked.sequence::text, 4, '0')
from ranked
where d.id = ranked.id;

alter table departments alter column code set not null;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'departments_code_format_check') then
    alter table departments add constraint departments_code_format_check
      check (code ~ '^[A-Z0-9_-]{1,64}$');
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'departments_organization_id_code_key') then
    alter table departments add constraint departments_organization_id_code_key
      unique (organization_id, code);
  end if;
end $$;

commit;
