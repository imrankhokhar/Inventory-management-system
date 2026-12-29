import Link from "next/link";

type InventoryPaginationProps = {
  pathname: string;
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  query: Record<string, string | undefined>;
};

function hrefFor(
  pathname: string,
  page: number,
  query: Record<string, string | undefined>
) {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

export function InventoryPagination({
  pathname,
  page,
  totalPages,
  total,
  pageSize,
  query,
}: InventoryPaginationProps) {
  if (total === 0) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-1">
      <p className="text-sm text-slate-500">
        Showing {start}–{end} of {total} items
      </p>
      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Link
            href={hrefFor(pathname, page - 1, query)}
            className="btn btn-soft btn-sm"
          >
            Previous
          </Link>
        ) : (
          <span className="btn btn-soft btn-sm opacity-50">
            Previous
          </span>
        )}
        <span className="text-sm text-slate-600">
          Page {page} of {totalPages}
        </span>
        {page < totalPages ? (
          <Link
            href={hrefFor(pathname, page + 1, query)}
            className="btn btn-soft btn-sm"
          >
            Next
          </Link>
        ) : (
          <span className="btn btn-soft btn-sm opacity-50">
            Next
          </span>
        )}
      </div>
    </div>
  );
}
