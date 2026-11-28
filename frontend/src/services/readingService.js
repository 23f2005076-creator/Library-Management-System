import api from "../api/axios";

export const getMyBooks = async () => {
  const response = await api.get("/reading/my-books");
  return response.data;
};

export const getReadingProgress = async (bookId) => {
  const response = await api.get(`/reading/${bookId}/progress`);
  return response.data;
};

export const updateReadingProgress = async (bookId, currentPage) => {
  const response = await api.put(`/reading/${bookId}/progress`, {
    current_page: currentPage,
  });
  return response.data;
};

export const getEbookPage = async (bookId, pageNumber) => {
  const response = await api.get(`/reading/${bookId}/content/${pageNumber}`);
  return response.data;
};

export const getOutline = async (bookId) => {
  const response = await api.get(`/reading/${bookId}/outline`);
  return response.data;
};
