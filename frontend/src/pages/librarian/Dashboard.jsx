import {
  BookOpen,
  ClipboardList,
  Users,
  Clock,
  Plus
} from "lucide-react";

import DashboardLayout from "../../layouts/DashboardLayout";
import DashboardHeader from "../../components/dashboard/DashboardHeader";
import StatCard from "../../components/dashboard/StatCard";
import QuickActionCard from "../../components/dashboard/QuickActionCard";
import RecentActivity from "../../components/dashboard/RecentActivity";
import LibrarianAnalyticsSection from "../../components/dashboard/analytics/LibrarianAnalyticsSection";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { getLibrarianDashboard } from "../../services/librarianDashboardService";


export default function Dashboard() {

    const navigate = useNavigate();

    const [stats, setStats] = useState({
        books:0,
        members:0,
        borrowed:0,
        available:0,
        pending_reservations:0,
        overdue_books:0,
        recent_activity:[]
    });

    useEffect(() => {

        async function loadDashboard() {

            try {

                const data = await getLibrarianDashboard();

                setStats(data);

            }

            catch (err) {

                console.error(err);

            }

        }

        loadDashboard();

    }, []);

    return (

        <DashboardLayout>

            <DashboardHeader
                title="Dashboard"
                subtitle="Manage books and library operations."
            />

            <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">

                <StatCard
                    title="Books"
                    value={stats.books}
                    icon={<BookOpen size={20} />}
                />

                <StatCard
                    title="Borrowed Today"
                    value={stats.borrowed}
                    icon={<ClipboardList size={20} />}
                />

                <StatCard
                    title="Reservations"
                    value={stats.pending_reservations}
                    icon={<Users size={20} />}
                />

                <StatCard
                    title="Overdue"
                    value={stats.overdue_books}
                    icon={<Clock size={20} />}
                    color="text-orange-600"
                    bg="bg-orange-50"
                />

            </div>

            <div className="grid lg:grid-cols-3 gap-6">

                <div className="lg:col-span-2">

                    <RecentActivity
                        activities={stats.recent_activity}
                    />

                </div>

                <div>

                    <QuickActionCard
                        title="Add New Book"
                        description="Create a new book record."
                        icon={<Plus size={20} />}
                        onClick={() => navigate("/librarian/manage-books")}
                    />

                </div>

            </div>

            <LibrarianAnalyticsSection />

        </DashboardLayout>

    );

}