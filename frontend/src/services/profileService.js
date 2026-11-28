import api from "../api/axios";

export async function updateProfile(data) {
    const response = await api.put("/users/me", data);
    return response.data;
}