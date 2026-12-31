// Every permission the app checks, with the label shown on the Roles page.
// The Roles page adds any missing ones to the "Permissions" table, and a role
// named "Admin" always gets all of them.
export const PERMISSION_DEFINITIONS = [
  { key: "dashboard.view", name: "View Dashboard", description: "Access the main dashboard" },
  { key: "inventory.view", name: "View Inventory", description: "View inventory list and details" },
  { key: "inventory.create", name: "Create Inventory", description: "Add new inventory items" },
  { key: "inventory.edit", name: "Edit Inventory", description: "Update inventory items" },
  { key: "inventory.delete", name: "Delete Inventory", description: "Remove inventory items" },
  { key: "inventory.approve", name: "Approve Inventory Changes", description: "Approve or reject status and condition changes" },
  { key: "employees.private", name: "Employee Private Details", description: "View and edit the contact number, CNIC number and personal email of employees who have a laptop, and the CNIC and signatures on handover and surrender details" },
  { key: "users.view", name: "View Users", description: "View user list" },
  { key: "users.create", name: "Create Users", description: "Add new users" },
  { key: "users.edit", name: "Edit Users", description: "Update users" },
  { key: "users.delete", name: "Delete Users", description: "Remove users" },
  { key: "roles.view", name: "View Roles", description: "View roles and permissions" },
  { key: "roles.manage", name: "Manage Roles", description: "Create and edit roles and permissions" },
  { key: "categories.view", name: "View Categories", description: "View inventory categories" },
  { key: "categories.manage", name: "Manage Categories", description: "Create and edit categories and departments" },
  { key: "settings.view", name: "View Settings", description: "Access settings" },
  { key: "settings.manage", name: "Manage Settings", description: "Change application settings" },
] as const;

export const ALL_PERMISSION_KEYS = PERMISSION_DEFINITIONS.map((p) => p.key);
