import api from "../api/axios";

export const getBookReviews = async (bookId) => {
  const response = await api.get(`/books/${bookId}/reviews`);
  return response.data;
};

export const getBookReviewSummary = async (bookId) => {
  const response = await api.get(`/books/${bookId}/reviews/summary`);
  return response.data;
};

export const submitReview = async (bookId, payload) => {
  const response = await api.post(`/books/${bookId}/reviews`, payload);
  return response.data;
};

export const deleteReview = async (bookId, reviewId) => {
  const response = await api.delete(`/books/${bookId}/reviews/${reviewId}`);
  return response.data;
};
