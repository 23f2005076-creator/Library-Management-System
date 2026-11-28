import api from "../api/axios";

export const getBooks = async (filters = {}) => {
    const response = await api.get("/books/", {
        params: filters,
    });

    return response.data;
};

export const getBookById = async (id) => {
    const response = await api.get(`/books/${id}`);
    return response.data;
};

export const createBook = async (bookData) => {
    const response = await api.post("/books/", bookData);
    return response.data;
};

export const updateBook = async (id, bookData) => {
    const response = await api.put(`/books/${id}`, bookData);
    return response.data;
};

export const deleteBook = async (id) => {
    const response = await api.delete(`/books/${id}`);
    return response.data;
};

export const archiveBook = async (id) => {
    const response = await api.post(`/books/${id}/archive`);
    return response.data;
};

export const unarchiveBook = async (id) => {
    const response = await api.post(`/books/${id}/unarchive`);
    return response.data;
};

export const getCategories = async () => {
    const response = await api.get("/books/categories");
    return response.data;
};

export const getRecommendedBooks = async (bookId) => {
    const response = await api.get(`/books/${bookId}/recommendations`);
    return response.data;
};

export const uploadBookCover = async (bookId, file) => {
    const formData = new FormData();
    formData.append("file", file);

    const response = await api.post(`/books/${bookId}/cover`, formData, {
        headers: { "Content-Type": undefined },
    });

    return response.data;
};

export const importBooks = async (file) => {
    const formData = new FormData();
    formData.append("file", file);

    const response = await api.post("/books/import", formData, {
        headers: { "Content-Type": undefined },
    });

    return response.data;
};

export const uploadBookPdf = async (bookId, file) => {
    const formData = new FormData();
    formData.append("file", file);

    const response = await api.post(`/books/${bookId}/pdf`, formData, {
        headers: { "Content-Type": undefined },
    });

    return response.data;
};

export const removeBookPdf = async (bookId) => {
    const response = await api.delete(`/books/${bookId}/pdf`);
    return response.data;
};