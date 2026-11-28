import api from "../api/axios";

// Staff-issued walk-in checkout only (librarian/admin) - see
// backend/app/services/borrow_service.borrow_book. A Member can never
// reach this; every member-initiated borrow goes through requestBorrow
// and a librarian's approval instead.
export const borrowBook = async (payload) => {

  const response = await api.post(
    "/borrow",
    payload
  );

  return response.data;

};

// Member-initiated request - physical AND e-book both require
// librarian approval now (see backend's request_borrow_book).
export const requestBorrow = async (bookId, borrowType) => {

  const response = await api.post(
    "/borrow/request",
    { book_id: bookId, borrow_type: borrowType }
  );

  return response.data;

};

// Kept for API completeness (see backend's request_return docstring) -
// not surfaced as the primary member action for physical returns
// anymore, which now show "Return at Library" instead.
export const requestReturn = async (borrowId) => {

  const response = await api.post(
    `/borrow/${borrowId}/request-return`
  );

  return response.data;

};

export const getBorrowHistory = async () => {

  const response = await api.get(
    "/borrow/history"
  );

  return response.data;

};

export const getCurrentBorrowedBooks = async () => {

  const response = await api.get(
    "/borrow/current"
  );

  return response.data;

};

// Physical: librarian/admin only. E-book: the owner can call this
// directly too - enforced server-side either way.
export const returnBook = async (borrowId) => {

  const response = await api.put(
    `/borrow/return/${borrowId}`
  );

  return response.data;

};


export const renewBook = async (borrowId) => {

    const response = await api.put(
        `/borrow/renew/${borrowId}`
    );

    return response.data;

};
