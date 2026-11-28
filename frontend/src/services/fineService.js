import api from "../api/axios";

export const getFines = async () => {

  const response = await api.get(
    "/fines/me"
  );

  return response.data;

};

export const payFine = async (fineId) => {

  const response = await api.put(
    `/fines/${fineId}/pay`
  );

  return response.data;

};