// Server-only: what an AI model can do with inventory items and approvals.
import { z } from "zod";
import {
  approveInventoryChange,
  createInventory,
  deleteInventory,
  rejectInventoryChange,
  updateInventory,
} from "@/app/actions/inventory";
import { addTool, byName, done, toForm, type ToolContext } from "@/lib/ai/toolkit";
import {
  EMPLOYEE_PRIVATE,
  isLaptop,
  sameEmployeeId,
  type AssignedEmployee,
} from "@/lib/assigned-employee";
import type { InventoryRow } from "@/lib/db-types";
import {
  EQUIPMENT_FIELDS,
  EQUIPMENT_TYPES,
  guessEquipmentType,
  type EquipmentDetail,
} from "@/lib/equipment";
import { LOW_STOCK, searchInventory } from "@/lib/inventory-list";
import {
  INVENTORY_CONDITIONS,
  INVENTORY_STATUSES,
  requestedOutcome,
} from "@/lib/inventory-meta";
import { employeesFor } from "@/lib/laptop-employees";
import { signoffsFor } from "@/lib/laptop-signoffs";
import { hasPermission } from "@/lib/permissions";
import {
  getChangeRequest,
  getInventoryById,
  listCategories,
  listDepartments,
  namesByIds,
  pendingRequestsFor,
} from "@/lib/queries";
import { db, unwrap } from "@/lib/supabase";
import {
  CHANGE_REQUEST_COLUMNS,
  INVENTORY_COLUMNS,
  T,
  escapeLike,
  toChangeRequest,
  toInventory,
} from "@/lib/tables";

type Raw = Record<string, unknown>;

const MAX_DETAILS = 40;

const status = z.enum(INVENTORY_STATUSES);
const condition = z.enum(INVENTORY_CONDITIONS);
const equipmentType = z.enum(EQUIPMENT_TYPES as [string, ...string[]]);
const quantity = z.number().int().min(0).max(1_000_000_000);
const sku = z.string().min(1).describe("The item's SKU, such as SKU-00012");
const details = z
  .array(z.strictObject({ label: z.string().min(1).max(60), value: z.string().max(300) }))
  .max(MAX_DETAILS);

const filters = {
  query: z
    .string()
    .max(200)
    .optional()
    .describe(
      'Short search words, not a sentence, such as "core i7 laptop" or "8gb ram or 512gb ssd". Every word must match, and "or" allows either side. Looks in names, notes and all equipment details. Leave out to include everything.'
    ),
  department: z.string().optional().describe("Exact department name"),
  category: z.string().optional().describe("Exact category name"),
  status: status.optional(),
  condition: condition.optional(),
  stock: z
    .enum(["low", "ok"])
    .optional()
    .describe(`"low" means ${LOW_STOCK} units or fewer, "ok" means more`),
};

async function loadNames() {
  const [categories, departments] = await Promise.all([listCategories(), listDepartments()]);
  return {
    categories,
    departments,
    categoryNames: new Map(categories.map((c) => [c.id, c.name])),
    departmentNames: new Map(departments.map((d) => [d.id, d.name])),
  };
}

type Names = Awaited<ReturnType<typeof loadNames>>;

function describeItem(item: InventoryRow, { categoryNames, departmentNames }: Names) {
  return {
    sku: item.sku,
    name: item.name,
    quantity: item.quantity,
    status: item.status,
    condition: item.condition,
    department: departmentNames.get(item.departmentId ?? "") ?? null,
    category: categoryNames.get(item.categoryId ?? "") ?? null,
    description: item.description,
    note: item.note,
    equipment_type: item.specs?.type || null,
    details: item.specs?.details ?? [],
  };
}

/** What the AI sees of an employee. Private fields only when asked for. */
function describeEmployee(employee: AssignedEmployee | undefined, includePrivate: boolean) {
  if (!employee) return null;
  return {
    employee_id: employee.employeeId,
    employee_name: employee.employeeName,
    official_email: employee.officialEmail || null,
    ...(includePrivate && {
      contact_number: employee.contactNumber || null,
      cnic_number: employee.cnicNumber || null,
      personal_email: employee.personalEmail || null,
    }),
  };
}

const publicEmployeeInput = {
  employee_id: z.string().max(40).optional(),
  employee_name: z.string().max(100).optional(),
  official_email: z.string().max(254).optional(),
};
const privateEmployeeInput = {
  contact_number: z.string().max(25).optional(),
  cnic_number: z.string().max(20).optional().describe("13 digits"),
  personal_email: z.string().max(254).optional(),
};
type EmployeeInput = z.infer<
  z.ZodObject<typeof publicEmployeeInput & typeof privateEmployeeInput>
>;

/** The website form's employee fields. Null empties them, so nobody has the laptop. */
function employeeForm(input: EmployeeInput | null, saved?: AssignedEmployee) {
  // Another ID is another person, who must not get the old one's details.
  const samePerson =
    saved && (!input?.employee_id || sameEmployeeId(saved.employeeId, input.employee_id));
  const base = input && samePerson ? saved : undefined;
  return {
    employeeId: input?.employee_id ?? base?.employeeId ?? "",
    employeeName: input?.employee_name ?? base?.employeeName ?? "",
    officialEmail: input?.official_email ?? base?.officialEmail ?? "",
    contactNumber: input?.contact_number ?? base?.contactNumber ?? "",
    cnicNumber: input?.cnic_number ?? base?.cnicNumber ?? "",
    personalEmail: input?.personal_email ?? base?.personalEmail ?? "",
  };
}

function requireLaptop(type: string, categoryName: string) {
  if (!isLaptop(type, categoryName)) {
    throw new Error("Only laptops can be assigned to an employee.");
  }
}

async function findItems(args: z.infer<z.ZodObject<typeof filters>>) {
  const names = await loadNames();
  const items = await searchInventory(
    {
      departmentId:
        args.department && byName(names.departments, args.department, "department").id,
      categoryId: args.category && byName(names.categories, args.category, "category").id,
      status: args.status,
      condition: args.condition,
      stock: args.stock,
    },
    args.query?.trim() ?? "",
    names.categoryNames,
    names.departmentNames
  );
  return { names, items };
}

const unitsIn = (items: InventoryRow[]) => items.reduce((sum, item) => sum + item.quantity, 0);

async function itemBySku(value: string) {
  const rows = unwrap<Raw[]>(
    await db()
      .from(T.inventories)
      .select(INVENTORY_COLUMNS)
      .ilike("Sku", escapeLike(value.trim()))
      .limit(2)
  );
  if (rows.length === 0) throw new Error(`There is no item with SKU "${value}".`);
  if (rows.length > 1) {
    throw new Error(`More than one item has SKU "${value}". Fix this on the website first.`);
  }
  return toInventory(rows[0]);
}

/** Applies changes to existing details: same label replaces, empty value removes. */
function mergeDetails(existing: EquipmentDetail[], changes: EquipmentDetail[]) {
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const merged = existing.map((detail) => ({ ...detail }));
  for (const change of changes) {
    const current = merged.find((detail) => same(detail.label, change.label));
    if (current) current.value = change.value;
    else merged.push({ ...change });
  }
  const kept = merged.filter((detail) => detail.value.trim());
  if (kept.length > MAX_DETAILS) {
    throw new Error(`An item can have at most ${MAX_DETAILS} details.`);
  }
  return kept;
}

export function addInventoryTools(context: ToolContext) {
  const { permissions } = context.user;
  const canSeePrivate = hasPermission(permissions, EMPLOYEE_PRIVATE);
  const employeeInput: z.ZodType<EmployeeInput> = z.strictObject(
    canSeePrivate ? { ...publicEmployeeInput, ...privateEmployeeInput } : publicEmployeeInput
  );
  const employeeHelp = canSeePrivate
    ? "Only for laptops: the employee who has it. All fields except official_email are needed."
    : "Only for laptops: the employee who has it. employee_id and employee_name are needed.";

  /** Employees of these items, leaving out anything that isn't a laptop. */
  const employeesOf = (items: InventoryRow[], { categoryNames }: Names) =>
    employeesFor(
      items
        .filter((item) => isLaptop(item.specs?.type, categoryNames.get(item.categoryId ?? "") ?? ""))
        .map((item) => item.id),
      permissions
    );

  addTool(context, "list_options", {
    permission: ["inventory.view", "inventory.create", "inventory.edit", "categories.view", "categories.manage"],
    kind: "read",
    title: "List departments, categories and choices",
    description:
      "Lists the departments, categories, statuses, conditions and equipment types that exist, with the usual detail fields for each type. Use it before adding items.",
    input: z.strictObject({}),
    run: async () => {
      const { categories, departments } = await loadNames();
      return {
        departments: departments.map(({ name, description }) => ({ name, description })),
        categories: categories.map(({ name, description }) => ({ name, description })),
        statuses: INVENTORY_STATUSES,
        conditions: INVENTORY_CONDITIONS,
        equipment_types: Object.fromEntries(
          Object.entries(EQUIPMENT_FIELDS).map(([type, fields]) => [type, fields.map((f) => f.label)])
        ),
      };
    },
  });

  addTool(context, "search_inventory", {
    permission: "inventory.view",
    kind: "read",
    title: "Search inventory",
    description:
      'Finds items. "matching_items" and "total_units" cover every match, even when only some are returned. An item is one record, and its quantity is how many units there are, so "how many laptops" means units. Generations are often not written down: search for "core i7 laptop", then work out the generation from each processor model (i7-6600U is 6th generation, i7-1355U is 13th) and add up those quantities. Laptops can also be found by the ID, name or official email of the employee who has them.',
    input: z.strictObject({
      ...filters,
      limit: z.number().int().min(1).max(100).default(50),
      offset: z.number().int().min(0).default(0).describe("How many matches to skip"),
    }),
    run: async ({ limit, offset, ...args }) => {
      const { names, items } = await findItems(args);
      const page = items.slice(offset, offset + limit);
      const employees = await employeesOf(page, names);
      return {
        matching_items: items.length,
        total_units: unitsIn(items),
        returned: page.length,
        more_available: offset + page.length < items.length,
        items: page.map((item) => ({
          ...describeItem(item, names),
          ...(employees.has(item.id) && {
            assigned_employee: describeEmployee(employees.get(item.id), false),
          }),
        })),
      };
    },
  });

  addTool(context, "summarize_inventory", {
    permission: "inventory.view",
    kind: "read",
    title: "Summarize inventory",
    description:
      "Counts items and adds up units, in groups. Use these exact numbers for reports instead of adding up items yourself.",
    input: z.strictObject({
      ...filters,
      group_by: z.enum(["department", "category", "status", "condition", "equipment_type"]),
    }),
    run: async ({ group_by, ...args }) => {
      const { names, items } = await findItems(args);
      const groups = new Map<string, InventoryRow[]>();
      for (const item of items) {
        const key = describeItem(item, names)[group_by] ?? "None";
        groups.set(key, [...(groups.get(key) ?? []), item]);
      }
      const totals = (rows: InventoryRow[]) => ({
        items: rows.length,
        units: unitsIn(rows),
        low_stock_items: rows.filter((item) => item.quantity <= LOW_STOCK).length,
      });
      return {
        total: totals(items),
        groups: [...groups]
          .map(([name, rows]) => ({ name, ...totals(rows) }))
          .sort((a, b) => b.units - a.units),
      };
    },
  });

  addTool(context, "get_item", {
    permission: ["inventory.view", "inventory.edit"],
    kind: "read",
    title: "Get one item",
    description: `Returns one item with all its details, the employee who has it and who approved, received, returned and collected it (laptops only; those four can only be changed on the website) and any change waiting for approval.${
      canSeePrivate
        ? " The employee's contact number, CNIC number and personal email are private: only repeat them when the user asks for them."
        : ""
    }`,
    input: z.strictObject({ sku }),
    run: async (args) => {
      const item = await itemBySku(args.sku);
      const [names, [request], users] = await Promise.all([
        loadNames(),
        pendingRequestsFor([item.id]),
        namesByIds(T.users, [item.updatedById ?? item.createdById]),
      ]);
      const outcome = request && requestedOutcome(request, item);
      const employee = (await employeesOf([item], names)).get(item.id);
      return {
        ...describeItem(item, names),
        assigned_employee: describeEmployee(employee, canSeePrivate),
        signoffs: isLaptop(item.specs?.type, names.categoryNames.get(item.categoryId ?? "") ?? "")
          ? ((await signoffsFor([item.id], permissions)).get(item.id) ?? null)
          : null,
        has_photo: Boolean(item.imageUrl),
        changed_by: users.get(item.updatedById ?? item.createdById ?? "") ?? null,
        changed_at: item.updatedAt,
        waiting_for_approval: outcome ?? null,
      };
    },
  });

  addTool(context, "add_item", {
    permission: "inventory.create",
    kind: "add",
    title: "Add an item",
    description:
      "Adds one inventory item and returns its new SKU. Ask the user for the department and quantity if they didn't say. Put every specification in details, one per label, using the usual labels from list_options, such as Processor, RAM and Storage. Never invent values. Photos can only be added on the website.",
    input: z.strictObject({
      name: z.string().trim().min(1),
      department: z.string().describe("Exact name of an existing department"),
      quantity,
      category: z.string().optional().describe("Exact name of an existing category"),
      status: status.default("Active"),
      condition: condition.default("Good"),
      description: z.string().optional(),
      note: z.string().optional(),
      equipment_type: equipmentType.optional(),
      details: details.optional(),
      assigned_employee: employeeInput.optional().describe(employeeHelp),
    }),
    run: async (args) => {
      const { categories, departments } = await loadNames();
      const department = byName(departments, args.department, "department");
      const category = args.category ? byName(categories, args.category, "category") : null;
      const specs = {
        type: args.equipment_type ?? guessEquipmentType(category?.name ?? ""),
        details: mergeDetails([], args.details ?? []),
      };
      if (args.assigned_employee) requireLaptop(specs.type, category?.name ?? "");
      const result = await done(
        createInventory(
          {},
          toForm({
            name: args.name,
            description: args.description,
            note: args.note,
            quantity: args.quantity,
            status: args.status,
            condition: args.condition,
            departmentId: department.id,
            categoryId: category?.id,
            specs: JSON.stringify(specs),
            ...(args.assigned_employee && employeeForm(args.assigned_employee)),
          })
        )
      );
      return { added: args.name, sku: result.sku };
    },
  });

  addTool(context, "update_item", {
    permission: "inventory.edit",
    kind: "change",
    title: "Change an item",
    description: `Changes one item. Send only what should change; everything else stays. An empty text clears a description, note or category. In details, a label that exists is replaced, a new one is added, and an empty value removes it.${
      hasPermission(permissions, "inventory.approve")
        ? ""
        : " Changes to status or condition wait until someone approves them."
    }`,
    input: z.strictObject({
      sku,
      name: z.string().trim().min(1).optional(),
      department: z.string().optional(),
      category: z.string().optional(),
      quantity: quantity.optional().describe("The new total, not the difference"),
      status: status.optional(),
      condition: condition.optional(),
      description: z.string().optional(),
      note: z.string().optional(),
      equipment_type: equipmentType.optional(),
      details: details.optional(),
      assigned_employee: employeeInput
        .nullable()
        .optional()
        .describe(
          `${employeeHelp} For the same employee, send only what changes. A different employee_id replaces the whole person. null means nobody has the laptop any more.`
        ),
    }),
    run: async (args) => {
      const [item, names] = await Promise.all([itemBySku(args.sku), loadNames()]);
      // Like the edit form: someone who can't approve starts from what was
      // already requested, so another change doesn't cancel that request.
      const [request] = hasPermission(permissions, "inventory.approve")
        ? []
        : await pendingRequestsFor([item.id]);
      const current = request ? requestedOutcome(request, item) : item;

      const category =
        args.category === undefined
          ? names.categories.find((c) => c.id === item.categoryId)
          : args.category.trim()
            ? byName(names.categories, args.category, "category")
            : undefined;
      const type = args.equipment_type ?? item.specs?.type ?? "";
      let employee: ReturnType<typeof employeeForm> | undefined;
      if (args.assigned_employee !== undefined) {
        requireLaptop(type, category?.name ?? "");
        const saved = (await employeesFor([item.id], permissions)).get(item.id);
        employee = employeeForm(args.assigned_employee, saved);
      }

      const result = await done(
        updateInventory(
          item.id,
          {},
          toForm({
            name: args.name ?? item.name,
            description: args.description ?? item.description,
            note: args.note ?? item.note,
            quantity: args.quantity ?? item.quantity,
            status: args.status ?? current.status,
            condition: args.condition ?? current.condition,
            departmentId: args.department
              ? byName(names.departments, args.department, "department").id
              : item.departmentId,
            categoryId: args.category === undefined ? item.categoryId : category?.id,
            specs: JSON.stringify({
              type,
              details: mergeDetails(item.specs?.details ?? [], args.details ?? []),
            }),
            ...employee,
          })
        )
      );
      const saved = await getInventoryById(item.id);
      const holder = saved && (await employeesOf([saved], names)).get(saved.id);
      return {
        message: result.message ?? "Saved.",
        item: saved && {
          ...describeItem(saved, names),
          ...(holder && { assigned_employee: describeEmployee(holder, false) }),
        },
      };
    },
  });

  addTool(context, "delete_item", {
    permission: "inventory.delete",
    kind: "delete",
    title: "Delete an item",
    description:
      "Permanently deletes one item with its photo and change requests. Only use it when the user clearly asked to delete this item.",
    input: z.strictObject({
      sku,
      name: z.string().describe("The item's current name, to make sure it is the right one"),
    }),
    run: async (args) => {
      const item = await itemBySku(args.sku);
      if (item.name.trim().toLowerCase() !== args.name.trim().toLowerCase()) {
        throw new Error(`Not deleted: ${item.sku} is "${item.name}", not "${args.name}".`);
      }
      await deleteInventory(item.id);
      return { deleted: item.name, sku: item.sku };
    },
  });

  addTool(context, "list_pending_changes", {
    permission: "inventory.approve",
    kind: "read",
    title: "List changes waiting for approval",
    description: "Lists status and condition changes that wait for approval, oldest first.",
    input: z.strictObject({}),
    run: async () => {
      const requests = unwrap<Raw[]>(
        await db()
          .from(T.changeRequests)
          .select(CHANGE_REQUEST_COLUMNS)
          .eq("ReviewStatus", "pending")
          .order("created_at", { ascending: true })
      ).map(toChangeRequest);
      const [items, users] = await Promise.all([
        Promise.all(requests.map((request) => getInventoryById(request.inventoryId))),
        namesByIds(T.users, requests.map((request) => request.requestedById)),
      ]);
      return requests.flatMap((request, index) => {
        const item = items[index];
        if (!item) return [];
        const outcome = requestedOutcome(request, item);
        return {
          request_id: request.id,
          sku: item.sku,
          item: item.name,
          requested_by: users.get(request.requestedById) ?? "Unknown user",
          requested_at: request.createdAt,
          status: { now: item.status, requested: outcome.status },
          condition: { now: item.condition, requested: outcome.condition },
        };
      });
    },
  });

  for (const [name, title, action, result] of [
    ["approve_change", "Approve a change", approveInventoryChange, "approved"],
    ["reject_change", "Reject a change", rejectInventoryChange, "rejected"],
  ] as const) {
    addTool(context, name, {
      permission: "inventory.approve",
      kind: "change",
      title,
      description: `${title} from list_pending_changes. Only use it for changes the user asked about.`,
      input: z.strictObject({ request_id: z.guid() }),
      run: async ({ request_id }) => {
        const before = await getChangeRequest(request_id);
        if (before?.reviewStatus !== "pending") {
          throw new Error("This change is no longer waiting for approval.");
        }
        await action(request_id);
        const after = await getChangeRequest(request_id);
        if (after?.reviewStatus !== result) throw new Error(`The change was not ${result}.`);
        const item = await getInventoryById(before.inventoryId);
        return {
          result,
          item: item && {
            sku: item.sku,
            name: item.name,
            status: item.status,
            condition: item.condition,
          },
        };
      },
    });
  }
}
