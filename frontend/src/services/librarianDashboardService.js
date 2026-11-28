import api from "../api/axios";

export async function getLibrarianDashboard() {

    const response = await api.get(
        "/dashboard/librarian-stats"
    );

    return response.data;
}

export async function getLibrarianAnalytics(trendDays = 7) {

    const response = await api.get(
        "/dashboard/librarian/analytics",
        { params: { trend_days: trendDays } }
    );

    return response.data;
}