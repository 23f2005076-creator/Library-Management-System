import { useEffect, useState } from "react";
import { XCircle, CalendarClock } from "lucide-react";
import { toast } from "react-toastify";

import DataTable from "../common/DataTable";
import Button from "../ui/Button";
import Pagination from "../ui/Pagination";

import {
    getReservationRecords,
    cancelReservation,
} from "../../services/librarianReservationService";

const PAGE_SIZE = 10;

const STATUS_STYLES = {

    waiting: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200",

    approved: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",

    cancelled: "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200",

    rejected: "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200",

};

function StatusBadge({ status }) {

    return (
        <span
            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                STATUS_STYLES[status] || STATUS_STYLES.waiting
            }`}
        >
            {status}
        </span>
    );

}

export default function ReservationTable({
    search,
    refresh,
}) {

    const [reservations, setReservations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(0);

    const loadReservations = async () => {

        try {

            const data = await getReservationRecords(search, page, PAGE_SIZE);

            setReservations(data.items);

            setPages(data.pages);

        }

        catch (error) {

            console.error(error);

            toast.error("Unable to load reservations.");

        }

        finally {

            setLoading(false);

        }

    };

    useEffect(() => {

        loadReservations();

    }, [search, refresh, page]);

    useEffect(() => {

        setPage(1);

    }, [search, refresh]);

    const handleCancel = async (id) => {

        try {

            await cancelReservation(id);

            toast.success("Reservation cancelled.");

            loadReservations();

        }

        catch {

            toast.error("Unable to cancel reservation.");

        }

    };

    const columns = [

        {
            key: "member",
            title: "Member",
            className: "font-medium text-slate-800",
            render: (row) => row.user.full_name,
        },

        {
            key: "book",
            title: "Book",
            render: (row) => row.book.title,
        },

        {
            key: "reservation_date",
            title: "Reservation Date",
            render: (row) =>
                new Date(row.reservation_date).toLocaleDateString(),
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

                data={reservations}

                loading={loading}

                emptyIcon={CalendarClock}

                emptyMessage="No reservations found."

                renderActions={(reservation) =>

                    reservation.status === "waiting" ? (

                        <Button
                            size="sm"
                            variant="danger"
                            onClick={() => handleCancel(reservation.id)}
                        >

                            <XCircle size={16} />

                            Cancel

                        </Button>

                    ) : (

                        "-"

                    )

                }

            />

            <Pagination

                page={page}

                pages={pages}

                onPageChange={setPage}

            />

        </>

    );

}
