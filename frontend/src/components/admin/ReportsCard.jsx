import {
    BookOpen,
    ClipboardList,
    IndianRupee,
    Download,
    Users,
} from "lucide-react";

import { useEffect, useState } from "react";
import { toast } from "react-toastify";

import Card from "../ui/Card";
import Button from "../ui/Button";
import StatCard from "../dashboard/StatCard";

import {
    downloadBooksReport,
    downloadBorrowsReport,
    downloadFinesReport,
    getReportsOverview,
} from "../../services/reportService";

export default function ReportsCard() {

    const [downloading, setDownloading] = useState(null);

    const [overview, setOverview] = useState(null);
    const [overviewError, setOverviewError] = useState(false);

    useEffect(() => {

        getReportsOverview()
            .then(setOverview)
            .catch(() => setOverviewError(true));

    }, []);

    const handleDownload = async (key, downloadFn) => {

        try {

            setDownloading(key);

            await downloadFn();

        }

        catch {

            toast.error("Unable to download report.");

        }

        finally {

            setDownloading(null);

        }

    };

    return (

        <div className="mt-8 space-y-8">

        {overviewError ? (

            <p className="text-sm text-slate-400">
                Unable to load the analytics overview.
            </p>

        ) : (

            <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">

                <StatCard
                    title="Total Books"
                    value={overview ? overview.total_books : "..."}
                    icon={<BookOpen size={20} />}
                />

                <StatCard
                    title="Total Borrows"
                    value={overview ? overview.total_borrows : "..."}
                    icon={<ClipboardList size={20} />}
                />

                <StatCard
                    title="Active Members"
                    value={overview ? overview.active_members : "..."}
                    icon={<Users size={20} />}
                />

                <StatCard
                    title="Outstanding Fines"
                    value={overview ? `₹${overview.outstanding_fines}` : "..."}
                    icon={<IndianRupee size={20} />}
                    color="text-orange-600"
                    bg="bg-orange-50"
                />

            </div>

        )}

        <div className="grid lg:grid-cols-3 gap-6">

            <Card hover={false}>

                <BookOpen
                    size={42}
                    className="text-blue-600 mb-4"
                />

                <h2 className="text-xl font-bold">

                    Books Report

                </h2>

                <p className="text-slate-500 mt-3 mb-6">

                    Export complete book inventory.

                </p>

                <Button
                    icon={<Download size={18}/>}
                    loading={downloading === "books"}
                    onClick={() => handleDownload("books", downloadBooksReport)}
                >

                    Download

                </Button>

            </Card>

            <Card hover={false}>

                <ClipboardList
                    size={42}
                    className="text-green-600 mb-4"
                />

                <h2 className="text-xl font-bold">

                    Borrow Report

                </h2>

                <p className="text-slate-500 mt-3 mb-6">

                    Download borrow history.

                </p>

                <Button
                    icon={<Download size={18}/>}
                    loading={downloading === "borrows"}
                    onClick={() => handleDownload("borrows", downloadBorrowsReport)}
                >

                    Download

                </Button>

            </Card>

            <Card hover={false}>

                <IndianRupee
                    size={42}
                    className="text-red-600 mb-4"
                />

                <h2 className="text-xl font-bold">

                    Fine Report

                </h2>

                <p className="text-slate-500 mt-3 mb-6">

                    Outstanding fines summary.

                </p>

                <Button
                    icon={<Download size={18}/>}
                    loading={downloading === "fines"}
                    onClick={() => handleDownload("fines", downloadFinesReport)}
                >

                    Download

                </Button>

            </Card>

        </div>

        </div>

    );

}