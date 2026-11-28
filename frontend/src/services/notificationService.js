import api from "../api/axios";

export async function getNotifications() {

    const response = await api.get(
        "/notifications/me"
    );

    return response.data;
}

export async function markNotificationRead(id) {

    const response = await api.put(
        `/notifications/read/${id}`
    );

    return response.data;
}

export async function markAllNotificationsRead() {

    const response = await api.put(
        "/notifications/read-all"
    );

    return response.data;
}