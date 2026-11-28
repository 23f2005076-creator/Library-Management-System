import { createPortal } from "react-dom";
import { X } from "lucide-react";

import IssueBookForm from "./IssueBookForm";

// Wraps IssueBookForm (the same component/backend call the Issue Books
// page's manual-issue section uses) with the book pre-selected, so
// Manage Books only needs the member's membership ID + a borrow type.
export default function IssueBookModal({ book, onClose, onSuccess }) {
  return createPortal(
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto relative">

        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 z-10 text-slate-400 hover:text-slate-700 transition bg-white rounded-full p-1"
        >
          <X size={20} />
        </button>

        <IssueBookForm
          preselectedBook={book}
          onIssued={() => {
            onSuccess?.();
            onClose();
          }}
        />

      </div>
    </div>,
    document.body
  );
}
