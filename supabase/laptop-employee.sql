-- Who each laptop is assigned to. Run once in Supabase: SQL Editor > New query.
-- Adds a new table only. Nothing in the existing tables changes.
create table if not exists public."LaptopEmployee" (
  "InventoryId" uuid primary key references public."Inventory" (id) on delete cascade,
  "EmployeeId" text not null,
  "EmployeeName" text not null,
  "ContactNumber" text,
  "CnicNumber" text,
  "PersonalEmail" text,
  "OfficialEmail" text,
  "UpdatedbyId" uuid references public."User" (id) on delete set null,
  "UpdatedAt" timestamptz not null default now()
);

-- Only the app's server may read this table, never a browser directly.
alter table public."LaptopEmployee" enable row level security;
revoke all on public."LaptopEmployee" from anon, authenticated;
grant all on public."LaptopEmployee" to service_role;

notify pgrst, 'reload schema';
