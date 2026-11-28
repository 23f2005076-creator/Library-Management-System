import { useEffect, useState } from "react";
import { BookOpen } from "lucide-react";

import DashboardLayout from "../../layouts/DashboardLayout";

import PageHeader from "../../components/ui/PageHeader";
import Badge from "../../components/ui/Badge";
import DataTable from "../../components/common/DataTable";
import FullScreenLoader from "../../components/ui/FullScreenLoader";
import Modal from "../../components/ui/Modal";
import Button from "../../components/ui/Button";

import {
  getBorrowHistory,
  returnBook,
  renewBook,
} from "../../services/borrowService";
import { getReadingProgress } from "../../services/readingService";

import { toast } from "react-toastify";

const STATUS_BADGES = {
  pending_approval: { label: "Pending Approval", color: "yellow" },
  approved: { label: "Approved — Collect at Library", color: "blue" },
  borrowed: { label: "Borrowed", color: "green" },
  overdue: { label: "Overdue", color: "red" },
  rejected: { label: "Rejected", color: "red" },
  cancelled: { label: "Cancelled", color: "gray" },
  returned: { label: "Returned", color: "gray" },
  lost: { label: "Lost", color: "red" },
  damaged: { label: "Damaged", color: "red" },
};

function BorrowHistory() {

  const [history, setHistory] = useState([]);

  const [loading, setLoading] = useState(true);

  // Holds { borrowId, percentage } while the "still reading" warning is
  // open; null the rest of the time.
  const [pendingReturn, setPendingReturn] = useState(null);
  const [checkingId, setCheckingId] = useState(null);

  useEffect(() => {

    loadHistory();

  }, []);

  async function loadHistory() {

    try {

      const data = await getBorrowHistory();

      setHistory(data);

    }

    catch {

      toast.error("Unable to load borrow history.");

    }

    finally {

      setLoading(false);

    }

  }

  async function handleReturn(id) {

    try {

      await returnBook(id);

      toast.success("Book returned successfully!");

      setPendingReturn(null);

      loadHistory();

    }

    catch (error) {

      toast.error(
        error.response?.data?.detail ||
        "Unable to return book."
      );

    }

  }

  // Physical books can only be returned at the library - a librarian
  // processes it, never the member directly. E-books left mid-read get
  // an "are you sure" warning before returning immediately; everything
  // else (not started, or already finished) returns immediately.
  async function initiateReturn(row) {

    setCheckingId(row.id);

    try {

      const progress = await getReadingProgress(row.book.id);

      if (progress.status === "in_progress") {
        setPendingReturn({
          borrowId: row.id,
          percentage: progress.progress_percentage,
        });
        return;
      }

      handleReturn(row.id);

    }

    catch {

      // Couldn't check progress (e.g. network hiccup) - don't block a
      // legitimate return over it.
      handleReturn(row.id);

    }

    finally {

      setCheckingId(null);

    }

  }

  async function handleRenew(id) {

  try {

    await renewBook(id);

    toast.success("Book renewed successfully!");

    loadHistory();

  }

  catch (error) {

    toast.error(
      error.response?.data?.detail ||
      "Unable to renew book."
    );

  }

}

  const columns = [

    {
      key: "book",
      title: "Book ID",
      render: (row) => row.book.id,
    },

    {
      key: "book",
      title: "Book Name",
      render: (row) => row.book.title,
    },

    {
      key: "borrow_type",
      title: "Type",
      render: (row) => (
        <span className="capitalize text-slate-600">
          {row.borrow_type === "ebook" ? "E-book" : "Physical"}
        </span>
      ),
    },

    {

      key: "borrow_date",

      title: "Borrow Date",

      render: (row) =>

        new Date(

          row.borrow_date

        ).toLocaleDateString(),

    },

    {

      key: "due_date",

      title: "Due Date",

      render: (row) =>

        row.due_date
          ? new Date(row.due_date).toLocaleDateString()
          : "—",

    },

    {

      key: "status",

      title: "Status",

      render: (row) => {
        const meta = STATUS_BADGES[row.status] || { label: row.status, color: "gray" };

        return (
          <Badge color={meta.color}>
            {meta.label}
          </Badge>
        );
      },

    },

  ];

  if (loading) {

    return <FullScreenLoader />;

  }

  return (

    <DashboardLayout>

      <PageHeader

        title="Borrow History"

        subtitle="Track all your borrow requests and loans."

      />

      <DataTable

        columns={columns}

        data={history}

        renderActions={(row) => {

          if (row.status === "approved") {
            return (
              <span className="text-sm text-slate-500">
                Collect at Library
              </span>
            );
          }

          if (row.status !== "borrowed" && row.status !== "overdue") {
            return "-";
          }

          if (row.borrow_type === "physical") {
            return (
              <div className="flex items-center gap-2">
                {row.status === "borrowed" && (
                  <button
                    onClick={() => handleRenew(row.id)}
                    className="px-4 py-2 rounded-xl bg-green-600 text-white hover:bg-green-700"
                  >
                    Renew
                  </button>
                )}

                <span className="text-sm text-slate-500">
                  Return at Library
                </span>
              </div>
            );
          }

          return (
            <div className="flex gap-2">

              {row.status === "borrowed" && (
                <button
                  onClick={() => handleRenew(row.id)}
                  className="px-4 py-2 rounded-xl bg-green-600 text-white hover:bg-green-700"
                >
                  Renew
                </button>
              )}

              <button
                onClick={() => initiateReturn(row)}
                disabled={checkingId === row.id}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {checkingId === row.id ? "Checking..." : "Return E-book"}
              </button>

            </div>
          );

        }}

      />

      {pendingReturn && (

        <Modal onClose={() => setPendingReturn(null)}>

          <div className="text-center">

            <BookOpen size={40} className="mx-auto text-amber-500" />

            <h3 className="text-xl font-bold mt-4 text-slate-900">
              You're only {pendingReturn.percentage}% through this book
            </h3>

            <p className="mt-2 text-slate-500">
              You haven't finished reading it yet. Are you sure you want
              to return it?
            </p>

            <div className="flex justify-center gap-4 mt-8">

              <Button
                variant="secondary"
                onClick={() => setPendingReturn(null)}
              >
                Keep Reading
              </Button>

              <Button
                variant="danger"
                onClick={() => handleReturn(pendingReturn.borrowId)}
              >
                Return Anyway
              </Button>

            </div>

          </div>

        </Modal>

      )}

    </DashboardLayout>

  );

}

export default BorrowHistory;
