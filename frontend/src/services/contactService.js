import api from "../api/axios";

export const CONTACT_CATEGORIES = [
  { value: "bug_report", label: "Bug Report" },
  { value: "book_issue", label: "Book Issue" },
  { value: "borrowing_issue", label: "Borrowing Issue" },
  { value: "reservation_issue", label: "Reservation Issue" },
  { value: "ebook_issue", label: "E-book / Reader Issue" },
  { value: "account_issue", label: "Account Issue" },
  { value: "fine_issue", label: "Fine Issue" },
  { value: "other", label: "Other" },
];

export function categoryLabel(value) {
  return CONTACT_CATEGORIES.find((c) => c.value === value)?.label || value;
}

export const sendContactMessage = async (data) => {
  const response = await api.post("/contact/", data);
  return response.data;
};

export const getMyContactMessages = async () => {
  const response = await api.get("/contact/mine");
  return response.data;
};

export const getContactUnreadCount = async () => {
  const response = await api.get("/contact/unread-count");
  return response.data.unread;
};

export const getAllContactMessages = async (params = {}) => {
  const response = await api.get("/contact/", { params });
  return response.data;
};

export const getContactMessage = async (id) => {
  const response = await api.get(`/contact/${id}`);
  return response.data;
};

export const markContactMessageUnread = async (id) => {
  const response = await api.post(`/contact/${id}/mark-unread`);
  return response.data;
};

export const deleteContactMessage = async (id) => {
  const response = await api.delete(`/contact/${id}`);
  return response.data;
};
