import {
  BookOpen,
  Users,
  UserCog,
  ClipboardList,
} from "lucide-react";
import { useState,useEffect } from "react";

import DashboardLayout from "../../layouts/DashboardLayout";

import DashboardHeader from "../../components/dashboard/DashboardHeader";
import StatCard from "../../components/dashboard/StatCard";
import QuickActionCard from "../../components/dashboard/QuickActionCard";
import {
    getAdminDashboard,
    getAdminActivity
} from "../../services/adminService";
import { useNavigate } from "react-router-dom";
import AdminRecentActivity from "../../components/dashboard/AdminRecentActivity";
import AdminAnalyticsSection from "../../components/dashboard/analytics/AdminAnalyticsSection";
import ContactMessagesWidget from "../../components/dashboard/ContactMessagesWidget";

export default function Dashboard() {

    const navigate = useNavigate();

    const [activities, setActivities] = useState([]);
    const [stats, setStats] = useState({

        books:0,

        members:0,

        librarians:0,

        borrowed:0,

    });

    useEffect(() => {

        async function loadDashboard() {

            try {

                const statsData =
                    await getAdminDashboard();

                setStats(statsData);

                const activityData =
                    await getAdminActivity();

                setActivities(activityData);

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

                subtitle="Manage users, librarians and reports."

            />

            <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">

                <StatCard

                    title="Books"

                    value={stats.books}

                    icon={<BookOpen size={20}/>}

                />

                <StatCard

                    title="Members"

                    value={stats.members}

                    icon={<Users size={20}/>}

                />

                <StatCard

                    title="Librarians"

                    value={stats.librarians}

                    icon={<UserCog size={20}/>}

                />

                <StatCard

                    title="Borrowed"

                    value={stats.borrowed}

                    icon={<ClipboardList size={20}/>}

                />

            </div>

            <div className="grid lg:grid-cols-3 gap-6">

                <div className="lg:col-span-2">

                    <AdminRecentActivity
                        activities={activities}
                    />

                </div>

                <div>

                    <QuickActionCard

                        title="Manage Users"

                        description="View all members and librarians."

                        onClick={() => navigate("/admin/users")}

                    />

                    <ContactMessagesWidget />

                </div>

            </div>

            <AdminAnalyticsSection />

        </DashboardLayout>

    );

}
