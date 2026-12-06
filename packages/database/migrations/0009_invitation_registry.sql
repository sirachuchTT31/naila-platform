-- Minimal global routing registry for tenant-scoped employee invitations.
begin;

alter table employee_invitations
  add constraint employee_invitations_id_org_token_key
  unique (id, organization_id, token_hash);

create table if not exists invitation_registry (
  token_hash varchar(128) primary key,
  organization_id uuid not null,
  invitation_id uuid not null,
  created_at timestamptz not null default now(),
  constraint invitation_registry_invitation_fk
    foreign key (invitation_id, organization_id, token_hash)
    references employee_invitations (id, organization_id, token_hash)
    on delete cascade
);

create index if not exists invitation_registry_invitation_idx
  on invitation_registry (invitation_id, organization_id);

commit;
