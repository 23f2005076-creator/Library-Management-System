import { useRef } from "react";
import { FileText, Upload, X, RotateCcw } from "lucide-react";

function formatSize(bytes) {
  if (!bytes && bytes !== 0) return "";
  const mb = bytes / (1024 * 1024);
  return mb >= 0.1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * Shared e-book PDF picker for Add/Edit book forms.
 *
 * Editing unrelated fields never touches the PDF: this component only
 * reports a change (a newly selected file, or an explicit "remove")
 * when the librarian actively interacts with it - the parent form
 * leaves the book's existing PDF untouched otherwise.
 */
function PdfField({
  currentFilename,   // string | null - PDF already attached to the book (edit mode only)
  currentSize,       // number | null
  file,              // File | null - newly selected replacement/new upload
  onFileChange,
  markedForRemoval = false,
  onToggleRemove,    // omit to hide Remove entirely (Add Book has nothing to remove yet)
}) {
  const inputRef = useRef(null);

  const handlePick = (e) => {
    const picked = e.target.files?.[0] || null;
    onFileChange(picked);
    e.target.value = "";
  };

  return (
    <div className="col-span-2">
      <label className="block mb-2 font-medium text-sm">
        E-Book PDF
      </label>

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        onChange={handlePick}
        className="hidden"
      />

      {file ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3">
          <span className="flex items-center gap-2 text-sm text-indigo-900 truncate">
            <FileText size={16} className="shrink-0" />
            {file.name}
            {file.size != null && (
              <span className="text-indigo-500">· {formatSize(file.size)}</span>
            )}
          </span>

          <button
            type="button"
            onClick={() => onFileChange(null)}
            className="text-indigo-600 hover:text-indigo-800 shrink-0"
            title="Cancel this selection"
          >
            <X size={16} />
          </button>
        </div>
      ) : markedForRemoval ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
          <span className="text-sm text-red-700">
            PDF will be removed when you save.
          </span>

          <button
            type="button"
            onClick={() => onToggleRemove(false)}
            className="flex items-center gap-1 text-sm text-red-700 hover:text-red-900 shrink-0"
          >
            <RotateCcw size={14} />
            Undo
          </button>
        </div>
      ) : currentFilename ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
          <span className="flex items-center gap-2 text-sm text-slate-700 truncate">
            <FileText size={16} className="shrink-0 text-slate-400" />
            {currentFilename}
            {currentSize != null && (
              <span className="text-slate-400">· {formatSize(currentSize)}</span>
            )}
          </span>

          <div className="flex gap-3 shrink-0">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
            >
              Replace PDF
            </button>

            {onToggleRemove && (
              <button
                type="button"
                onClick={() => onToggleRemove(true)}
                className="text-sm font-medium text-red-600 hover:text-red-800"
              >
                Remove PDF
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 px-4 py-3">
          <span className="text-sm text-slate-400">
            No PDF attached
          </span>

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-800"
          >
            <Upload size={14} />
            Choose PDF
          </button>
        </div>
      )}
    </div>
  );
}

export default PdfField;
