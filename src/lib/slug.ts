/** Slug that marks the department shown on the Kitchen Inventory page. */
export const KITCHEN_SLUG = "kitchen";

export function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
