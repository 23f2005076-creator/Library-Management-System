import { useEffect, useState } from "react";
import { CheckCircle, XCircle, ClipboardList, BookOpen, Tablet } from "lucide-react";
import { toast } from "react-toastify";

import DataTable from "../common/DataTable";
import Avatar from "../ui/Avatar";
import Button from "../ui/Button";
import Badge from "../ui/Badge";
import Pagination from "../ui/Pagination";

import {
    getBorrowRecords,
    approveBorrowRequest,
    rejectBorrowRequest,
} from "../../services/librarianBorrowService";

const PAGE_SIZE = 10;

function formatDateTime(value) {
    return new Date(value).toLocaleString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
    });
}

export default function BorrowRequestsTable({ search, refresh }) {

    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(0);
    const [processingId, setProcessingId] = useState(null);

    const loadRequests = async () => {

        try {

            const data = await getBorrowRecords(search, page, PAGE_SIZE, {
                status: "pending_approval",
            });

            setRequests(data.items);
            setPages(data.pages);

        } catch (error) {

            console.error(error);
            toast.error("Unable to load borrow requests.");

        } finally {

            setLoading(false);

        }

    };

    useEffect(() => {
        loadRequests();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search, refresh, page]);

    useEffect(() => {
        setPage(1);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search, refresh]);

    // The button says "Issue" (matching this page's name) but calls the
    // exact same approve endpoint as before: physical -> APPROVED
    // (awaiting collection), e-book -> BORROWED (access granted
    // immediately) - see backend approve_borrow_request.
    const handleIssue = async (id) => {

        setProcessingId(id);

        try {

            await approveBorrowRequest(id);
            toast.success("Request approved.");
            loadRequests();

        } catch (error) {

            toast.error(
                error.response?.data?.detail ||
                "Unable to approve this request."
            );

        } finally {

            setProcessingId(null);

        }

    };

    const handleReject = async (id) => {

        if (!window.confirm("Reject this borrow request?")) return;

        setProcessingId(id);

        try {

            await rejectBorrowRequest(id);
            toast.success("Borrow request rejected.");
            loadRequests();

        } catch (error) {

            toast.error(
                error.response?.data?.detail ||
                "Unable to reject this request."
            );

        } finally {

            setProcessingId(null);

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
                <div>
                    <p className="text-slate-700">{row.book.title}</p>
                    <p className="text-xs text-slate-400">#{row.book.id}</p>
                </div>
            ),
        },

        {
            key: "borrow_type",
            title: "Requested Type",
            render: (row) => (
                <div>
                    <span className="inline-flex items-center gap-1.5 text-slate-700 capitalize">
                        {row.borrow_type === "ebook" ? <Tablet size={14} /> : <BookOpen size={14} />}
                        {row.borrow_type === "ebook" ? "E-book" : "Physical Book"}
                    </span>
                    <p className="text-xs text-slate-400 mt-1 max-w-56">
                        {row.borrow_type === "ebook"
                            ? "After approval, e-book access will be granted."
                            : "Member must collect this book from the library."}
                    </p>
                </div>
            ),
        },

        {
            key: "borrow_date",
            title: "Request Date",
            render: (row) => formatDateTime(row.borrow_date),
        },

        {
            key: "availability",
            title: "Current Availability",
            render: (row) =>
                row.borrow_type === "ebook" ? (
                    <Badge color="blue">Unlimited</Badge>
                ) : row.book.available_copies > 0 ? (
                    <Badge color="green">{row.book.available_copies} available</Badge>
                ) : (
                    <Badge color="red">None available</Badge>
                ),
        },

    ];

    return (

        <>

            <DataTable

                columns={columns}

                data={requests}

                loading={loading}

                emptyIcon={ClipboardList}

                emptyMessage="No pending borrow requests."

                renderActions={(row) => (

                    <>

                        <Button
                            size="sm"
                            disabled={processingId === row.id}
                            onClick={() => handleIssue(row.id)}
                        >
                            <CheckCircle size={16} />
                            Issue
                        </Button>

                        <Button
                            size="sm"
                            variant="danger"
                            disabled={processingId === row.id}
                            onClick={() => handleReject(row.id)}
                        >
                            <XCircle size={16} />
                            Reject
                        </Button>

                    </>

                )}

            />

            <Pagination

                page={page}

                pages={pages}

                onPageChange={setPage}

            />

        </>

    );

}
