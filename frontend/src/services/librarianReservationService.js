import api from "../api/axios";

export const getReservationRecords = async (search = "", page = 1, pageSize = 10) => {

    const response = await api.get(
        "/reservations",
        {
            params: {
                search,
                page,
                page_size: pageSize,
            },
        }
    );

    return response.data;

};

export const cancelReservation = async (reservationId) => {
    const response = await api.put(`/reservations/cancel/${reservationId}`);
    return response.data;
};

// Informational only - view the live FIFO queue for one book. There is
// deliberately no "approve" action; fulfillment is automatic (see
// backend process_next_reservation).
export const getReservationQueue = async (bookId) => {
    const response = await api.get(`/reservations/queue/${bookId}`);
    return response.data;
};