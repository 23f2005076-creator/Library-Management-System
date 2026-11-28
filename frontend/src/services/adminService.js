import api from "../api/axios";

export async function getAdminDashboard() {

    const response = await api.get(
        "/dashboard/admin-stats"
    );

    return response.data;
}

export async function getAdminActivity() {

    const response = await api.get(
        "/dashboard/admin-activity"
    );

    return response.data;
}

export async function getAdminAnalytics(trendDays = 7) {

    const response = await api.get(
        "/dashboard/admin/analytics",
        { params: { trend_days: trendDays } }
    );

    return response.data;
}