import { db } from "@/lib/supabase";
import { T } from "@/lib/tables";

/**
 * Next SKU from the "SkuSequence" table (columns: id, Counter).
 * Uses compare-and-swap (update only if Counter is unchanged) so two items
 * created at the same moment never get the same SKU.
 */
export async function generateNextSku(): Promise<string> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const current = await db()
      .from(T.skuSequence)
      .select("id, Counter")
      .order("id", { ascending: true })
      .limit(1);
    if (current.error) throw new Error(`Reading SkuSequence failed: ${current.error.message}`);

    const row = current.data?.[0];

    if (!row) {
      const created = await db()
        .from(T.skuSequence)
        .insert({ Counter: 1 })
        .select("id, Counter");
      if (created.error) throw new Error(`Creating SkuSequence failed: ${created.error.message}`);
      return formatSku(1);
    }

    const counter = Number(row.Counter ?? 0) || 0;
    const next = counter + 1;

    const updated = await db()
      .from(T.skuSequence)
      .update({ Counter: next })
      .eq("id", row.id)
      .eq("Counter", counter)
      .select("id");
    if (updated.error) throw new Error(`Updating SkuSequence failed: ${updated.error.message}`);

    if (updated.data && updated.data.length > 0) {
      return formatSku(next);
    }
    // Someone else took this number; try again.
  }

  throw new Error("Could not reserve a SKU number. Please try again.");
}

function formatSku(n: number) {
  return `SKU-${String(n).padStart(5, "0")}`;
}
