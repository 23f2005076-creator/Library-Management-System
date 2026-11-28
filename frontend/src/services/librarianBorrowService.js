import api from "../api/axios";

export const getBorrowRecords = async (search = "", page = 1, pageSize = 10, extraParams = {}) => {

    const response = await api.get("/borrow/", {
        params: { search, page, page_size: pageSize, ...extraParams },
    });

    return response.data;

};

// Shared by both the "Issue Books" page's manual-issue form and the
// "Manage Books" page's per-book Issue Book modal - same backend call
// either way (see backend/app/services/borrow_service.borrow_book).
// payload: { user_id, book_id, borrow_type }
export const issueBook = async (payload) => {

    const response = await api.post("/borrow/", payload);

    return response.data;

};

// Library card ID lookup for the staff-assisted Issue Books flow.
export const getMemberByMembershipId = async (membershipId) => {

    const response = await api.get(`/users/by-membership/${membershipId}`);

    return response.data;

};

export const returnIssuedBook = async (borrowId) => {

    const response = await api.put(`/borrow/return/${borrowId}`);

    return response.data;

};

export const markBorrowLost = async (borrowId) => {

    const response = await api.put(`/borrow/${borrowId}/lost`);

    return response.data;

};

export const markBorrowDamaged = async (borrowId) => {

    const response = await api.put(`/borrow/${borrowId}/damaged`);

    return response.data;

};

export const approveBorrowRequest = async (borrowId) => {

    const response = await api.put(`/borrow/${borrowId}/approve`);

    return response.data;

};

export const rejectBorrowRequest = async (borrowId) => {

    const response = await api.put(`/borrow/${borrowId}/reject`);

    return response.data;

};

export const cancelReturnRequest = async (borrowId) => {

    const response = await api.put(`/borrow/${borrowId}/cancel-return-request`);

    return response.data;

};

export const confirmCollection = async (borrowId) => {

    const response = await api.put(`/borrow/${borrowId}/confirm-collection`);

    return response.data;

};

export const cancelApprovedBorrow = async (borrowId) => {

    const response = await api.put(`/borrow/${borrowId}/cancel-approved`);

    return response.data;

};
