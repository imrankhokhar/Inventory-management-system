-- Who approved, received, returned and collected each laptop, with signatures.
-- Run once in Supabase: SQL Editor > New query. Adds a new table only.
create table if not exists public."LaptopSignoff" (
  "InventoryId" uuid not null references public."Inventory" (id) on delete cascade,
  "Role" text not null check ("Role" in ('approved', 'received', 'returned', 'collected')),
  "PersonName" text not null,
  "EmployeeId" text,
  "Designation" text,
  "SignedOn" date,
  "Via" text,
  "CnicNumber" text,
  "Signature" text,
  "UpdatedbyId" uuid references public."User" (id) on delete set null,
  "UpdatedAt" timestamptz not null default now(),
  primary key ("InventoryId", "Role")
);

-- Only the app's server may read this table, never a browser directly.
alter table public."LaptopSignoff" enable row level security;
revoke all on public."LaptopSignoff" from anon, authenticated;
grant all on public."LaptopSignoff" to service_role;

notify pgrst, 'reload schema';
