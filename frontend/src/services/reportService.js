import api from "../api/axios";

const downloadCsv = async (path, filename) => {
  const response = await api.get(path, { responseType: "blob" });

  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement("a");

  link.href = url;
  link.setAttribute("download", filename);

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.URL.revokeObjectURL(url);
};

export const downloadBooksReport = () =>
  downloadCsv("/dashboard/reports/books", "books-report.csv");

export const downloadBorrowsReport = () =>
  downloadCsv("/dashboard/reports/borrows", "borrow-report.csv");

export const downloadFinesReport = () =>
  downloadCsv("/dashboard/reports/fines", "fine-report.csv");

export const getReportsOverview = async () => {
  const response = await api.get("/dashboard/reports/overview");
  return response.data;
};
