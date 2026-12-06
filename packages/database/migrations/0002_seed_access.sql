insert into roles (key, description, system) values
  ('owner','Organization owner',true), ('hr_admin','HR administrator',true), ('manager','People manager',true), ('employee','Standard employee',true)
on conflict (key) do update set description = excluded.description, system = excluded.system;
insert into permissions (key, description) values
  ('organization.read','Read organization data'), ('organization.manage','Manage organization data'),
  ('employee.read','Read employee data'), ('employee.manage','Manage employee data'),
  ('access.manage','Manage access assignments'), ('audit.read','Read audit events')
on conflict (key) do update set description = excluded.description;
