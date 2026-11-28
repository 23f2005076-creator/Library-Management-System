import { useEffect, useState } from "react";
import { RotateCcw, BookOpen, AlertTriangle, XOctagon, Undo2, Users } from "lucide-react";

import DataTable from "../common/DataTable";
import Avatar from "../ui/Avatar";
import Pagination from "../ui/Pagination";
import Badge from "../ui/Badge";
import ReservationQueueModal from "./ReservationQueueModal";

import {
    getBorrowRecords,
    returnIssuedBook,
    markBorrowLost,
    markBorrowDamaged,
    cancelReturnRequest,
    confirmCollection,
    cancelApprovedBorrow,
} from "../../services/librarianBorrowService";

import { toast } from "react-toastify";

const PAGE_SIZE = 10;

const STATUS_STYLES = {

    borrowed: "bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200",

    approved: "bg-purple-50 text-purple-700 ring-1 ring-inset ring-purple-200",

    overdue: "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200",

    returned: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",

    lost: "bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-200",

    damaged: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200",

    pending_approval: "bg-slate-100 text-slate-500 ring-1 ring-inset ring-slate-200",

    rejected: "bg-slate-100 text-slate-500 ring-1 ring-inset ring-slate-200",

    cancelled: "bg-slate-100 text-slate-500 ring-1 ring-inset ring-slate-200",

};

const STATUS_LABELS = {
    pending_approval: "Pending Approval",
    approved: "Awaiting Collection",
};

function StatusBadge({ status }) {

    return (
        <span
            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                STATUS_STYLES[status] || STATUS_STYLES.borrowed
            }`}
        >
            {STATUS_LABELS[status] || status}
        </span>
    );

}

function formatDate(value) {

    if (!value) return "—";

    return new Date(value).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
    });

}

export default function ReturnBooksTable({ search }) {

    const [records, setRecords] = useState([]);

    const [loading, setLoading] = useState(true);

    const [page, setPage] = useState(1);

    const [pages, setPages] = useState(0);

    const [refresh, setRefresh] = useState(false);

    const [queueFor, setQueueFor] = useState(null); // { bookId, bookTitle } | null

    const loadRecords = async () => {

        try {

            // Not showing PENDING_APPROVAL requests here - those live on
            // the Issue Books page instead, so this table stays focused
            // on books that are actually out (or awaiting collection).
            const data = await getBorrowRecords(search, page, PAGE_SIZE, {});

            setRecords((data.items || []).filter((r) => r.status !== "pending_approval"));
            setPages(data.pages);

        }

        catch (err) {

            console.error(err);

            toast.error("Unable to load borrow records.");

        }

        finally {

            setLoading(false);

        }

    };

    useEffect(() => {

        loadRecords();
        // eslint-disable-next-line react-hooks/exhaustive-deps

    }, [search, refresh, page]);

    useEffect(() => {

        setPage(1);
        // eslint-disable-next-line react-hooks/exhaustive-deps

    }, [search]);

    const reload = () => setRefresh((r) => !r);

    const handleReturn = async (borrowId) => {

        try {

            await returnIssuedBook(borrowId);

            toast.success("Book returned successfully.");

            reload();

        }

        catch (error) {

            toast.error(
                error.response?.data?.detail ||
                "Unable to return book."
            );

        }

    };

    const handleMarkLost = async (borrowId) => {

        try {

            await markBorrowLost(borrowId);

            toast.success("Book marked as lost.");

            reload();

        }

        catch (error) {

            toast.error(
                error.response?.data?.detail ||
                "Unable to mark book as lost."
            );

        }

    };

    const handleMarkDamaged = async (borrowId) => {

        try {

            await markBorrowDamaged(borrowId);

            toast.success("Book marked as damaged.");

            reload();

        }

        catch (error) {

            toast.error(
                error.response?.data?.detail ||
                "Unable to mark book as damaged."
            );

        }

    };

    const handleDeclineReturn = async (borrowId) => {

        try {

            await cancelReturnRequest(borrowId);

            toast.success("Return request declined.");

            reload();

        }

        catch (error) {

            toast.error(
                error.response?.data?.detail ||
                "Unable to decline return request."
            );

        }

    };

    const handleConfirmCollection = async (borrowId) => {

        try {

            await confirmCollection(borrowId);

            toast.success("Collection confirmed - book is now issued.");

            reload();

        }

        catch (error) {

            toast.error(
                error.response?.data?.detail ||
                "Unable to confirm collection."
            );

        }

    };

    const handleCancelApproved = async (borrowId) => {

        if (!window.confirm("Cancel this approved request? The copy will go back into circulation.")) return;

        try {

            await cancelApprovedBorrow(borrowId);

            toast.success("Request cancelled and copy released.");

            reload();

        }

        catch (error) {

            toast.error(
                error.response?.data?.detail ||
                "Unable to cancel this request."
            );

        }

    };

    const columns = [

        {
            key: "member",
            title: "Member",
            render: (row) => (
                <div className="flex items-center gap-3">
                    <Avatar name={row.user.full_name} />
                    <div>
                        <p className="font-medium text-slate-800">{row.user.full_name}</p>
                        <p className="text-xs text-slate-400">{row.user.membership_id}</p>
                    </div>
                </div>
            ),
        },

        {
            key: "book",
            title: "Book",
            render: (row) => (
                <div className="flex items-center gap-2">
                    <span>{row.book.title}</span>
                    {row.return_requested && (
                        <Badge color="yellow">Return Requested</Badge>
                    )}
                </div>
            ),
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
            render: (row) => formatDate(row.borrow_date),
        },

        {
            key: "due_date",
            title: "Due Date",
            render: (row) => formatDate(row.due_date),
        },

        {
            key: "status",
            title: "Status",
            render: (row) => <StatusBadge status={row.status} />,
        },

    ];

    return (

        <>

            <DataTable

                columns={columns}

                data={records}

                loading={loading}

                emptyIcon={BookOpen}

                emptyMessage="No borrow records found."

                renderActions={(record) => {

                    const isPhysicalActive =
                        record.borrow_type === "physical" &&
                        (record.status === "borrowed" || record.status === "overdue");

                    if (record.status === "approved") {

                        return (
                            <div className="flex items-center gap-2 flex-wrap">

                                <button
                                    type="button"
                                    onClick={() => handleConfirmCollection(record.id)}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-emerald-700"
                                >
                                    Confirm Collection
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleCancelApproved(record.id)}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors duration-150 hover:bg-slate-200"
                                >
                                    <Undo2 size={14} />
                                    Cancel
                                </button>

                            </div>
                        );

                    }

                    if (record.status !== "borrowed" && record.status !== "overdue") {
                        return "-";
                    }

                    return (

                        <div className="flex items-center gap-2 flex-wrap">

                            {isPhysicalActive && (
                                <button
                                    type="button"
                                    onClick={() => setQueueFor({ bookId: record.book.id, bookTitle: record.book.title })}
                                    title="View reservation queue"
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors duration-150 hover:bg-slate-200"
                                >
                                    <Users size={14} />
                                    Queue
                                </button>
                            )}

                            <button
                                type="button"
                                onClick={() => handleReturn(record.id)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-slate-700"
                            >
                                <RotateCcw size={14} />
                                {record.return_requested ? "Process Return" : "Return"}
                            </button>

                            {record.return_requested && (
                                <button
                                    type="button"
                                    onClick={() => handleDeclineReturn(record.id)}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors duration-150 hover:bg-slate-200"
                                >
                                    <Undo2 size={14} />
                                    Decline
                                </button>
                            )}

                            {isPhysicalActive && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => handleMarkDamaged(record.id)}
                                        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-800 transition-colors duration-150 hover:bg-amber-200"
                                    >
                                        <AlertTriangle size={14} />
                                        Damaged
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => handleMarkLost(record.id)}
                                        className="inline-flex items-center gap-1.5 rounded-lg bg-orange-100 px-3 py-2 text-xs font-semibold text-orange-800 transition-colors duration-150 hover:bg-orange-200"
                                    >
                                        <XOctagon size={14} />
                                        Lost
                                    </button>
                                </>
                            )}

                        </div>

                    );

                }}

            />

            <Pagination

                page={page}

                pages={pages}

                onPageChange={setPage}

            />

            {queueFor && (
                <ReservationQueueModal
                    bookId={queueFor.bookId}
                    bookTitle={queueFor.bookTitle}
                    onClose={() => setQueueFor(null)}
                />
            )}

        </>

    );

}
