import api from "../api/axios";

// Unauthenticated - safe for the landing page, navbar, sidebar, and
// auth screens, which render before/without a login.
export const getPublicSettings = async () => {

    const response = await api.get("/settings/public");

    return response.data;

};

export const getSettings = async () => {

    const response = await api.get("/settings/");

    return response.data;

};

export const updateSettings = async (data) => {

    const response = await api.put("/settings", data);

    return response.data;

};