import api from "../api/axios";

export const reserveBook = async (payload) => {

  const response = await api.post(
    "/reservations",
    payload
  );

  return response.data;

};

export const getReservations = async () => {

  const response = await api.get(
    "/reservations/me"
  );

  return response.data;

};

export const cancelReservation = async (id) => {

  const response = await api.put(
    `/reservations/cancel/${id}`
  );

  return response.data;

};