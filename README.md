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
- **Departments & categories** — manage in Settings, or add new ones from the inventory form

## Tech stack

- Next.js (App Router) + TypeScript
- Supabase (PostgreSQL) via `@supabase/supabase-js`
- Tailwind CSS

## Getting started

```bash
npm install
npm run dev -- -p 3001
```

Open [http://localhost:3001](http://localhost:3001).

## How login and users work

- A role named **Admin** always has every permission. Other roles get permissions from
  `RolePermissions` → `Permissions."Key"`.
- Adding a user in the app (or self sign-up) creates the Supabase Auth login and the `User` row.
  If no role is chosen, `RoleID` is left to the database default.

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | Lint |
