import {
  BookOpen,
  Clock,
  IndianRupee,
  Bookmark,
  Search,
  User
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import FullScreenLoader from "../../components/ui/FullScreenLoader";
import DashboardHeader from "../../components/dashboard/DashboardHeader";
import StatCard from "../../components/dashboard/StatCard";
import QuickActionCard from "../../components/dashboard/QuickActionCard";
import MemberRecentActivity from "../../components/dashboard/MemberRecentActivity";
import MemberAnalyticsSection from "../../components/dashboard/analytics/MemberAnalyticsSection";
import { useDashboard } from "../../hooks/useDashboard";
import { useAuth } from "../../hooks/useAuth";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getMemberActivity } from "../../services/dashboardService";

function Dashboard() {

  const navigate = useNavigate();
  const [activities, setActivities] = useState([]);

  const { user } = useAuth();
  const { stats, loading } = useDashboard();

  useEffect(() => {

      async function loadActivities() {

          try {

              const activityData = await getMemberActivity();

              setActivities(activityData);

          }

          catch (err) {

              console.error(err);

          }

      }

      loadActivities();

  }, []);

  if (loading) {
    return <FullScreenLoader />;
  }

  
  return (

    <DashboardLayout>

      <DashboardHeader
        title="Dashboard"
        subtitle={`Welcome back, ${user?.full_name || "Reader"}.`}
      />

      {/* Stats */}

      <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">

        <StatCard
          title="Borrowed Books"
          value={stats.borrowedBooks}
          icon={<BookOpen size={20} />}
        />

        <StatCard
          title="Reservations"
          value={stats.reservations}
          icon={<Bookmark size={20} />}
        />

        <StatCard
          title="Outstanding Fine"
          value={`₹${stats.unpaidFine}`}
          icon={<IndianRupee size={20} />}
        />

        <StatCard
          title="Due Soon"
          value={stats.dueSoon ?? 0}
          icon={<Clock size={20} />}
          color="text-orange-600"
          bg="bg-orange-50"
        />

      </div>

      {/* Lower Grid */}

      <div className="grid lg:grid-cols-3 gap-6">

        <div className="lg:col-span-2">

          <MemberRecentActivity
            activities={activities}
          />

        </div>

        <div className="space-y-4">

          <QuickActionCard
            title="Search Books"
            description="Browse the complete library."
            icon={<Search size={20} />}
            onClick={() => navigate("/member/search-books")}
          />

          <QuickActionCard
            title="My Profile"
            description="Update your profile details."
            icon={<User size={20} />}
            onClick={() => navigate("/member/profile")}
          />

        </div>

      </div>

      <MemberAnalyticsSection />

    </DashboardLayout>

  );

}

export default Dashboard;