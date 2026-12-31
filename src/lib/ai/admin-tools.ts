// Server-only: what an AI model can do with categories, departments, users,
// roles and settings.
import { randomBytes } from "crypto";
import { z } from "zod";
import { createCategory, deleteCategory, updateCategory } from "@/app/actions/categories";
import { createDepartment, deleteDepartment, updateDepartment } from "@/app/actions/departments";
import { createRole, deleteRole, updateRole } from "@/app/actions/roles";
import { saveColorScheme, updateBranding } from "@/app/actions/settings";
import { createUser, deleteUser, updateUser } from "@/app/actions/users";
import { isAdminRoleName, loadRoleAndPermissions } from "@/lib/access";
import { addTool, byName, done, toForm, type ToolContext } from "@/lib/ai/toolkit";
import { COLOR_SCHEMES } from "@/lib/color-schemes";
import { ALL_PERMISSION_KEYS, PERMISSION_DEFINITIONS } from "@/lib/permission-keys";
import { ensurePermissions } from "@/lib/permissions-sync";
import { listCategories, listDepartments } from "@/lib/queries";
import { db, unwrap } from "@/lib/supabase";
import { ROLE_COLUMNS, T, USER_COLUMNS, toRole, toUser } from "@/lib/tables";
import { findUserByEmail } from "@/lib/user-accounts";

type Raw = Record<string, unknown>;

const text = z.string().trim().min(1);

async function listRoles() {
  return unwrap<Raw[]>(await db().from(T.roles).select(ROLE_COLUMNS).order("Name")).map(toRole);
}

async function userByEmail(email: string) {
  const user = await findUserByEmail(email.trim());
  if (!user) throw new Error(`There is no user with the email "${email}".`);
  return user;
}

function addNameTools(context: ToolContext) {
  const kinds = [
    {
      what: "category",
      list: listCategories,
      create: createCategory,
      update: updateCategory,
      remove: deleteCategory,
      onDelete: "Items in it stay, without a category.",
    },
    {
      what: "department",
      list: listDepartments,
      create: createDepartment,
      update: updateDepartment,
      remove: deleteDepartment,
      onDelete: "Only works when no items are in it.",
    },
  ];

  for (const { what, list, create, update, remove, onDelete } of kinds) {
    addTool(context, `add_${what}`, {
      permission: "categories.manage",
      kind: "add",
      title: `Add a ${what}`,
      description: `Adds a ${what}. Check list_options first, so there are no near duplicates.`,
      input: z.strictObject({ name: text, description: z.string().optional() }),
      run: async (args) => {
        await done(create({}, toForm(args)));
        return { added: args.name };
      },
    });

    addTool(context, `update_${what}`, {
      permission: "categories.manage",
      kind: "change",
      title: `Change a ${what}`,
      description: `Renames a ${what} or changes its description. Send only what should change.`,
      input: z.strictObject({
        name: text.describe("The current name"),
        new_name: text.optional(),
        description: z.string().optional(),
      }),
      run: async (args) => {
        const row = byName(await list(), args.name, what);
        const name = args.new_name ?? row.name;
        await done(
          update(row.id, {}, toForm({ name, description: args.description ?? row.description }))
        );
        return { saved: name };
      },
    });

    addTool(context, `delete_${what}`, {
      permission: "categories.manage",
      kind: "delete",
      title: `Delete a ${what}`,
      description: `Permanently deletes a ${what}. ${onDelete} Only use it when the user clearly asked for it.`,
      input: z.strictObject({ name: text }),
      run: async (args) => {
        const row = byName(await list(), args.name, what);
        await done<{ error?: string } | void>(remove(row.id));
        return { deleted: row.name };
      },
    });
  }
}

function addUserTools(context: ToolContext) {
  const email = z.string().trim().min(3);

  addTool(context, "list_users", {
    permission: "users.view",
    kind: "read",
    title: "List users",
    description: "Lists every user with their email, role and whether they can sign in.",
    input: z.strictObject({}),
    run: async () => {
      const [users, roles] = await Promise.all([
        db().from(T.users).select(USER_COLUMNS).order("Name"),
        listRoles(),
      ]);
      const roleNames = new Map(roles.map((role) => [role.id, role.name]));
      return unwrap<Raw[]>(users)
        .map(toUser)
        .map((user) => ({
          name: user.name,
          email: user.email,
          role: roleNames.get(user.roleId ?? "") ?? null,
          active: user.active,
        }));
    },
  });

  addTool(context, "add_user", {
    permission: "users.create",
    kind: "add",
    title: "Add a user",
    description:
      "Adds a user. Never ask for or accept a password: afterwards, tell the user to set one on the website under Users, Edit User.",
    input: z.strictObject({ name: text, email, role: text.describe("Exact role name") }),
    run: async (args) => {
      const role = byName(await listRoles(), args.role, "role");
      // Nobody knows this password. It only keeps the account closed until
      // someone sets a real one on the website, away from the AI chat.
      const password = `${randomBytes(24).toString("base64url")}aA1!`;
      await done(
        createUser({}, toForm({ name: args.name, email: args.email, password, roleId: role.id }))
      );
      return {
        added: args.email,
        next_step: "Set a password on the website under Users, Edit User. Until then they can't sign in.",
      };
    },
  });

  addTool(context, "update_user", {
    permission: "users.edit",
    kind: "change",
    title: "Change a user",
    description:
      "Changes a user's name, email or role, or turns their account on or off. Send only what should change. Passwords can only be changed on the website.",
    input: z.strictObject({
      email: email.describe("The user's current email"),
      new_name: text.optional(),
      new_email: email.optional(),
      role: text.optional().describe("Exact role name"),
      active: z.boolean().optional(),
    }),
    run: async (args) => {
      const user = await userByEmail(args.email);
      const role = args.role ? byName(await listRoles(), args.role, "role") : null;
      const active = args.active ?? user.active;
      await done(
        updateUser(
          user.id,
          {},
          toForm({
            name: args.new_name ?? user.name,
            email: args.new_email ?? user.email,
            roleId: role?.id ?? user.roleId,
            active: active ? "on" : undefined,
          })
        )
      );
      return { saved: args.new_email ?? user.email };
    },
  });

  addTool(context, "delete_user", {
    permission: "users.delete",
    kind: "delete",
    title: "Delete a user",
    description:
      "Permanently deletes a user and their login. Only use it when the user clearly asked for it.",
    input: z.strictObject({ email }),
    run: async (args) => {
      const user = await userByEmail(args.email);
      await done(deleteUser(user.id));
      return { deleted: user.email };
    },
  });
}

function addRoleTools(context: ToolContext) {
  const permissions = z
    .array(z.enum(ALL_PERMISSION_KEYS as [string, ...string[]]))
    .describe("The role's complete list of permissions");

  const permissionIds = async (keys: string[]) => {
    await ensurePermissions();
    if (keys.length === 0) return [];
    const rows = unwrap<Raw[]>(await db().from(T.permissions).select("id").in("Key", keys));
    return rows.map((row) => String(row.id));
  };

  const roleForm = (name: string, description: string | null | undefined, ids: string[]) => {
    const form = toForm({ name, description });
    for (const id of ids) form.append("permissionIds", id);
    return form;
  };

  addTool(context, "list_roles", {
    permission: ["roles.view", "roles.manage", "users.create", "users.edit"],
    kind: "read",
    title: "List roles",
    description: "Lists every role with its permissions, and what each permission allows.",
    input: z.strictObject({}),
    run: async () => {
      const roles = await listRoles();
      const access = await Promise.all(roles.map((role) => loadRoleAndPermissions(role.id)));
      return {
        roles: roles.map((role, index) => ({
          name: role.name,
          description: role.description,
          permissions: access[index].permissions,
        })),
        permission_meanings: Object.fromEntries(
          PERMISSION_DEFINITIONS.map((p) => [p.key, p.description])
        ),
      };
    },
  });

  addTool(context, "add_role", {
    permission: "roles.manage",
    kind: "add",
    title: "Add a role",
    description: "Adds a role with these permissions.",
    input: z.strictObject({ name: text, description: z.string().optional(), permissions }),
    run: async (args) => {
      const ids = await permissionIds(args.permissions);
      await done(createRole({}, roleForm(args.name, args.description, ids)));
      return { added: args.name };
    },
  });

  addTool(context, "update_role", {
    permission: "roles.manage",
    kind: "change",
    title: "Change a role",
    description:
      "Changes a role for everyone who has it. Send only what should change. If you send permissions, they replace the whole list.",
    input: z.strictObject({
      name: text.describe("The current name"),
      new_name: text.optional(),
      description: z.string().optional(),
      permissions: permissions.optional(),
    }),
    run: async (args) => {
      const role = byName(await listRoles(), args.name, "role");
      const ids = args.permissions
        ? await permissionIds(args.permissions)
        : unwrap<Raw[]>(
            await db().from(T.rolePermissions).select("PermissionId").eq("RoleId", role.id)
          ).map((row) => String(row.PermissionId));
      const name = args.new_name ?? role.name;
      await done(
        updateRole(role.id, {}, roleForm(name, args.description ?? role.description, ids))
      );
      return { saved: name };
    },
  });

  addTool(context, "delete_role", {
    permission: "roles.manage",
    kind: "delete",
    title: "Delete a role",
    description:
      "Permanently deletes a role that no user has. Only use it when the user clearly asked for it.",
    input: z.strictObject({ name: text }),
    run: async (args) => {
      const role = byName(await listRoles(), args.name, "role");
      await done(deleteRole(role.id));
      return { deleted: role.name };
    },
  });
}

function addSettingsTools(context: ToolContext) {
  addTool(context, "rename_app", {
    permission: "settings.manage",
    kind: "change",
    title: "Change the app name",
    description: "Changes the name shown to everyone in the app.",
    input: z.strictObject({ name: text }),
    run: async (args) => {
      await done(updateBranding({}, toForm({ appName: args.name })));
      return { app_name: args.name };
    },
  });

  if (!isAdminRoleName(context.user.roleName)) return;
  addTool(context, "set_color_scheme", {
    permission: "settings.manage",
    kind: "change",
    title: "Change the color scheme",
    description: "Changes the color scheme that everyone sees.",
    input: z.strictObject({
      scheme: z.enum(COLOR_SCHEMES.map((scheme) => scheme.name) as [string, ...string[]]),
    }),
    run: async (args) => {
      await done(saveColorScheme(byName(COLOR_SCHEMES, args.scheme, "color scheme").id));
      return { color_scheme: args.scheme };
    },
  });
}

export function addAdminTools(context: ToolContext) {
  addNameTools(context);
  addUserTools(context);
  addRoleTools(context);
  addSettingsTools(context);
}
