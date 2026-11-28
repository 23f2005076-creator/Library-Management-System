import api from "../api/axios";

export async function getDashboardStats() {

  const [
    borrowedRes,
    reservationRes,
    fineRes,
  ] = await Promise.all([
    api.get("/borrow/current"),
    api.get("/reservations/me"),
    api.get("/fines/me"),
  ]);

  

  const unpaidFine = fineRes.data
    .filter((fine) => !fine.paid)
    .reduce((sum, fine) => sum + fine.amount, 0);

  // "Due soon" reuses the due_date already returned with each current
  // borrow - overdue or due within the next 3 days - rather than a
  // second due-date calculation.
  const now = Date.now();
  const dueSoonWindowMs = 3 * 24 * 60 * 60 * 1000;

  const dueSoon = borrowedRes.data.filter((borrow) => {
    const dueAt = new Date(borrow.due_date).getTime();
    return dueAt - now <= dueSoonWindowMs;
  }).length;

  return {
    borrowedBooks: borrowedRes.data.length,
    reservations: reservationRes.data.length,
    unpaidFine,
    dueSoon,
    borrowedList: borrowedRes.data,
    reservationList: reservationRes.data,
    fineList: fineRes.data,
  };
}

export async function getMemberActivity() {

    const response = await api.get(
        "/dashboard/member-activity"
    );

    return response.data;
}

export async function getMemberAnalytics() {

    const response = await api.get(
        "/dashboard/member/analytics"
    );

    return response.data;
}