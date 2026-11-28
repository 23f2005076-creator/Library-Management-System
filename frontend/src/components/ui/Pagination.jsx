import { ChevronLeft, ChevronRight } from "lucide-react";

function Pagination({ page, pages, onPageChange }) {

  if (!pages || pages <= 1) {
    return null;
  }

  return (
    <div className="flex items-center justify-between px-1 pt-4">
      <p className="text-sm text-slate-500">
        Page {page} of {pages}
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="
            inline-flex items-center gap-1 rounded-lg border border-slate-200
            px-3 py-2 text-sm font-medium text-slate-600
            hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent
            transition
          "
        >
          <ChevronLeft size={16} />
          Prev
        </button>

        <button
          type="button"
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
          className="
            inline-flex items-center gap-1 rounded-lg border border-slate-200
            px-3 py-2 text-sm font-medium text-slate-600
            hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent
            transition
          "
        >
          Next
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

export default Pagination;
