export const INVENTORY_PAGE_SIZE = 10;

export const INVENTORY_STATUSES = [
  "Active",
  "Inactive",
  "In Maintenance",
  "Disposed",
] as const;

export const INVENTORY_CONDITIONS = [
  "New",
  "Good",
  "Fair",
  "Poor",
  "Damaged",
] as const;

export type InventoryStatus = (typeof INVENTORY_STATUSES)[number];
export type InventoryCondition = (typeof INVENTORY_CONDITIONS)[number];

export function isInventoryStatus(value: string): value is InventoryStatus {
  return (INVENTORY_STATUSES as readonly string[]).includes(value);
}

export function isInventoryCondition(
  value: string
): value is InventoryCondition {
  return (INVENTORY_CONDITIONS as readonly string[]).includes(value);
}

/**
 * Status and condition an item would have if this change request were approved.
 * A field the requester didn't change keeps the item's current value, so a
 * request never undoes something changed since it was made.
 */
export function requestedOutcome(
  request: {
    currentStatus: string;
    requestedStatus: string;
    currentCondition: string;
    requestedCondition: string;
  },
  item: { status: string; condition: string }
) {
  return {
    status:
      request.requestedStatus !== request.currentStatus
        ? request.requestedStatus
        : item.status,
    condition:
      request.requestedCondition !== request.currentCondition
        ? request.requestedCondition
        : item.condition,
  };
}

export function statusBadgeClass(status: string) {
  switch (status) {
    case "Active":
      return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-900";
    case "Inactive":
      return "bg-slate-100 text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700";
    case "In Maintenance":
      return "bg-amber-50 text-amber-700 ring-1 ring-amber-100 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-900";
    case "Disposed":
      return "bg-red-50 text-red-700 ring-1 ring-red-100 dark:bg-red-950/50 dark:text-red-300 dark:ring-red-900";
    default:
      return "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";
  }
}

export function conditionBadgeClass(condition: string) {
  switch (condition) {
    case "New":
      return "bg-cyan-50 text-cyan-700 ring-1 ring-cyan-100 dark:bg-cyan-950/50 dark:text-cyan-300 dark:ring-cyan-900";
    case "Good":
      return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-900";
    case "Fair":
      return "bg-amber-50 text-amber-700 ring-1 ring-amber-100 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-900";
    case "Poor":
      return "bg-orange-50 text-orange-700 ring-1 ring-orange-100 dark:bg-orange-950/50 dark:text-orange-300 dark:ring-orange-900";
    case "Damaged":
      return "bg-red-50 text-red-700 ring-1 ring-red-100 dark:bg-red-950/50 dark:text-red-300 dark:ring-red-900";
    default:
      return "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";
  }
}
