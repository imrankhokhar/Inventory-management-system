import { InventoryListView } from "@/components/inventory/InventoryListView";

export default async function KitchenInventoryPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    department?: string;
    category?: string;
    status?: string;
    condition?: string;
    stock?: string;
    page?: string;
    pending?: string;
  }>;
}) {
  const params = await searchParams;
  return (
    <InventoryListView
      searchParams={params}
      pathname="/inventories/kitchen"
      kitchenOnly
    />
  );
}
