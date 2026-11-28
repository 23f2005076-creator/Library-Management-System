import api from "./axios";

export const getBooks = async (params = {}) => {

    const response = await api.get("/books/", {

        params,

    });

    return response.data;

};

export const getBookById = async (id) => {
    const response = await api.get(`/books/${id}`);
    return response.data;
};

export const getCategories = async () => {

    const response = await api.get("/books/categories");

    return response.data;

};