"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { RotateCcw, Search } from "lucide-react";
import {
  INVENTORY_CONDITIONS,
  INVENTORY_STATUSES,
} from "@/lib/inventory-meta";

type Option = { id: string; name: string };

type InventoryFiltersProps = {
  categories: Option[];
  departments: Option[];
  lockDepartmentId?: string;
};

const FILTER_KEYS = [
  "q",
  "department",
  "category",
  "status",
  "condition",
  "stock",
] as const;

export function InventoryFilters({
  categories,
  departments,
  lockDepartmentId,
}: InventoryFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const qParam = searchParams.get("q") ?? "";
  const [search, setSearch] = useState(qParam);

  useEffect(() => {
    setSearch(qParam);
  }, [qParam]);

  function applyFilters(next: Record<string, string>) {
    const params = new URLSearchParams();

    for (const key of FILTER_KEYS) {
      const value = (next[key] ?? searchParams.get(key) ?? "").trim();
      if (value) params.set(key, value);
    }

    if (lockDepartmentId) {
      params.delete("department");
    }

    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  }

  useEffect(() => {
    const handle = window.setTimeout(() => {
      if (search.trim() === qParam) return;
      applyFilters({ q: search });
    }, 300);

    return () => window.clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, qParam]);

  function resetFilters() {
    setSearch("");
    router.push(pathname);
  }

  const selectClass =
    "field px-2.5 text-sm";

  return (
    <div className="surface-card space-y-2 p-3">
      <div className="flex items-center gap-2">
        <label className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search any detail, e.g. core i7 8gb ram 512 ssd"
            aria-label="Search inventory"
            className="field pl-10"
          />
        </label>

        <button
          type="button"
          onClick={resetFilters}
          className="btn btn-soft shrink-0"
        >
          <RotateCcw className="h-4 w-4" />
          Reset
        </button>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-2">
        {!lockDepartmentId && (
          <select
            value={searchParams.get("department") ?? ""}
            onChange={(event) => applyFilters({ department: event.target.value })}
            className={selectClass}
          >
            <option value="">All departments</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        )}

        <select
          value={searchParams.get("category") ?? ""}
          onChange={(event) => applyFilters({ category: event.target.value })}
          className={selectClass}
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>

        <select
          value={searchParams.get("status") ?? ""}
          onChange={(event) => applyFilters({ status: event.target.value })}
          className={selectClass}
        >
          <option value="">All statuses</option>
          {INVENTORY_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        <select
          value={searchParams.get("condition") ?? ""}
          onChange={(event) => applyFilters({ condition: event.target.value })}
          className={selectClass}
        >
          <option value="">All conditions</option>
          {INVENTORY_CONDITIONS.map((condition) => (
            <option key={condition} value={condition}>
              {condition}
            </option>
          ))}
        </select>

        <select
          value={searchParams.get("stock") ?? ""}
          onChange={(event) => applyFilters({ stock: event.target.value })}
          className={selectClass}
        >
          <option value="">All stock levels</option>
          <option value="low">Low stock (≤5)</option>
          <option value="ok">In stock (&gt;5)</option>
        </select>
      </div>
    </div>
  );
}
