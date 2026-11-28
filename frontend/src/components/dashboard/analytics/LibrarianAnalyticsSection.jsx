import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, BookX, CalendarClock, PackageX } from "lucide-react";

import { getLibrarianAnalytics } from "../../../services/librarianDashboardService";

import ChartCard from "./ChartCard";
import BorrowingTrendChart from "./BorrowingTrendChart";
import InventoryDonutChart from "./InventoryDonutChart";
import TrendRangeToggle from "./TrendRangeToggle";

const TREND_OPTIONS = [
  { value: 7, label: "7 Days" },
  { value: 30, label: "30 Days" },
];

function TodayStat({ label, value }) {
  return (
    <div className="rounded-xl bg-slate-50 px-4 py-3 text-center">
      <p className="text-2xl font-bold text-slate-900">{value}</p>
      <p className="text-xs text-slate-500 mt-1">{label}</p>
    </div>
  );
}

export default function LibrarianAnalyticsSection() {
  const navigate = useNavigate();
  const [trendDays, setTrendDays] = useState(7);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);

    try {
      const result = await getLibrarianAnalytics(trendDays);
      setData(result);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [trendDays]);

  useEffect(() => {
    load();
  }, [load]);

  const attentionItems = data
    ? [
        {
          key: "overdue",
          count: data.attention.overdue_count,
          label: "overdue book(s)",
          icon: CalendarClock,
          to: "/librarian/return-books",
        },
        {
          key: "reservations",
          count: data.attention.pending_reservations_count,
          label: "pending reservation(s)",
          icon: BookX,
          to: "/librarian/reservation-management",
        },
        {
          key: "stock",
          count: data.attention.out_of_stock_count,
          label: "book(s) with no available copies",
          icon: PackageX,
          to: "/librarian/manage-books",
        },
      ].filter((item) => item.count > 0)
    : [];

  return (
    <div className="space-y-6">
      <ChartCard title="Today's Activity" loading={loading} error={error} onRetry={load} height={110}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <TodayStat label="Borrowed" value={data?.today.borrowed ?? 0} />
          <TodayStat label="Returned" value={data?.today.returned ?? 0} />
          <TodayStat label="New Reservations" value={data?.today.new_reservations ?? 0} />
          <TodayStat label="Overdue" value={data?.today.overdue ?? 0} />
        </div>
      </ChartCard>

      <div className="grid lg:grid-cols-2 gap-6">
        <ChartCard
          title="Borrow vs Return"
          action={
            <TrendRangeToggle value={trendDays} onChange={setTrendDays} options={TREND_OPTIONS} />
          }
          loading={loading}
          error={error}
          onRetry={load}
          isEmpty={
            !!data && data.borrow_return_trend.every((d) => d.borrowed === 0 && d.returned === 0)
          }
          emptyMessage="No activity in this period yet."
        >
          <div style={{ height: 260 }}>
            <BorrowingTrendChart data={data?.borrow_return_trend || []} />
          </div>
        </ChartCard>

        <ChartCard title="Inventory Status" loading={loading} error={error} onRetry={load}>
          <div style={{ height: 260 }}>
            <InventoryDonutChart inventory={data?.inventory} />
          </div>
        </ChartCard>
      </div>

      <ChartCard title="Needs Attention" loading={loading} error={error} onRetry={load} height={140}>
        {attentionItems.length === 0 ? (
          <p className="text-sm text-slate-400 py-6 text-center">
            Nothing needs your attention right now.
          </p>
        ) : (
          <div className="space-y-2">
            {attentionItems.map((item) => (
              <button
                key={item.key}
                onClick={() => navigate(item.to)}
                className="
                  w-full flex items-center gap-3 rounded-xl border border-amber-200
                  bg-amber-50 px-4 py-3 text-left hover:bg-amber-100 transition
                "
              >
                <AlertTriangle size={18} className="text-amber-600 shrink-0" />
                <span className="text-sm text-slate-800">
                  <strong>{item.count}</strong> {item.label}
                </span>
              </button>
            ))}
          </div>
        )}
      </ChartCard>
    </div>
  );
}
