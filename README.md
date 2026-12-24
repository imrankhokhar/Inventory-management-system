# StockDesk — Inventory Management System

Full-stack inventory management app with user login, roles, and permissions.

## Features

- **Authentication** — email/password login and self sign-up (new users get the Staff role)
- **RBAC** — users, roles, and permissions
- **Menu**
  1. Dashboard
  2. Inventories
  3. Kitchen Inventory
  4. Approvals
  5. Users
  6. Roles & Permissions
  7. Settings (branding, departments, categories, theme)
- **Inventory** — auto SKU (`SKU-00001`), name, description, quantity, department, category, status, condition, photo, note
- **Approvals** — status/condition changes by users without `inventory.approve` wait for an approver
- **Departments & categories** — manage in Settings, or add new ones from the inventory form

## Tech stack

- Next.js (App Router) + TypeScript
- Supabase (PostgreSQL) via `@supabase/supabase-js`
- NextAuth (credentials) — users and passwords live in the `users` table
- Tailwind CSS

## Getting started

1. **Database.** The app uses the existing Supabase tables: `User`, `Role`, `Permissions`,
   `RolePermissions`, `Category`, `Department`, `Inventory`, `InventoryChangeRequest`,
   `SkuSequence`, `AppSettings`. All table/column names are mapped in `src/lib/tables.ts`.
2. **Environment.** `.env` needs `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (the secret key),
   `AUTH_SECRET`, `NEXTAUTH_URL`, `AUTH_URL`.
3. **Run.**

   ```bash
   npm install
   npm run dev -- -p 3001
   ```

Open [http://localhost:3001](http://localhost:3001).

## How login and users work

- Passwords are stored in **Supabase Auth** (Authentication → Users), not in the `User` table.
  Login checks the password there, then loads name, role and `Active` from `User` by email.
- A role named **Admin** always has every permission. Other roles get permissions from
  `RolePermissions` → `Permissions."Key"`.
- Adding a user in the app (or self sign-up) creates the Supabase Auth login and the `User` row.
  If no role is chosen, `RoleID` is left to the database default.
- Inventory photos and the logo are stored in `public/uploads` on the server's disk.

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | Lint |
