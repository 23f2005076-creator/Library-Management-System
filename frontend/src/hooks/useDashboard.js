import { useEffect, useState } from "react";
import { getDashboardStats } from "../services/dashboardService";

export function useDashboard() {

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {

    async function loadDashboard() {

      try {

        const data = await getDashboardStats();

        setStats(data);

      } catch (error) {

        console.error("Dashboard Error:", error);

      } finally {

        setLoading(false);

      }

    }

    loadDashboard();

  }, []);

  return {
    stats,
    loading,
  };
}