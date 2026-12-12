"use client";

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

interface PaginationProps {
  pagination: PaginationMeta;
  currentCount: number;
  loading?: boolean;
  onPageChange: (nextPage: number) => void;
  itemLabel?: string;
}

export function Pagination({
  pagination,
  currentCount,
  loading = false,
  onPageChange,
  itemLabel = "records",
}: PaginationProps) {
  const canGoPrev = pagination.page > 1 && !loading;
  const canGoNext = pagination.page < pagination.totalPages && !loading;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3 text-sm text-slate-600">
      <div>
        Showing{" "}
        <span className="font-medium text-slate-900">{currentCount}</span> of{" "}
        <span className="font-medium text-slate-900">
          {pagination.totalCount}
        </span>{" "}
        {itemLabel} (Page{" "}
        <span className="font-medium text-slate-900">{pagination.page}</span> of{" "}
        <span className="font-medium text-slate-900">
          {pagination.totalPages}
        </span>
        )
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={!canGoPrev}
          onClick={() => onPageChange(Math.max(1, pagination.page - 1))}
          className="rounded-lg border bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={!canGoNext}
          onClick={() =>
            onPageChange(Math.min(pagination.totalPages, pagination.page + 1))
          }
          className="rounded-lg border bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}
