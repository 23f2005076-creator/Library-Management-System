import { useCallback, useEffect, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
} from "recharts";
import { BookMarked, IndianRupee, Users2 } from "lucide-react";

import { getAdminAnalytics } from "../../../services/adminService";

import ChartCard from "./ChartCard";
import BorrowingTrendChart from "./BorrowingTrendChart";
import InventoryDonutChart from "./InventoryDonutChart";
import TrendRangeToggle from "./TrendRangeToggle";
import { CHART_COLORS, formatShortDate } from "./chartColors";

const TREND_OPTIONS = [
  { value: 7, label: "7 Days" },
  { value: 30, label: "30 Days" },
  { value: 180, label: "6 Months" },
];

const RESERVATION_LABELS = {
  waiting: "Waiting",
  approved: "Approved",
  cancelled: "Cancelled",
  rejected: "Rejected",
};

function RankedList({ items, primary, secondary, emptyMessage }) {
  if (items.length === 0) {
    return (
      <p className="text-sm text-slate-400 py-10 text-center">{emptyMessage}</p>
    );
  }

  return (
    <ol className="space-y-3">
      {items.map((item, index) => (
        <li key={index} className="flex items-center gap-3">
          <span className="w-6 h-6 shrink-0 rounded-full bg-slate-100 text-slate-500 text-xs font-bold flex items-center justify-center">
            {index + 1}
          </span>

          <span className="flex-1 min-w-0 truncate text-slate-800 font-medium">
            {primary(item)}
          </span>

          <span className="text-sm text-slate-500 shrink-0">
            {secondary(item)}
          </span>
        </li>
      ))}
    </ol>
  );
}

export default function AdminAnalyticsSection() {
  const [trendDays, setTrendDays] = useState(7);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);

    try {
      const result = await getAdminAnalytics(trendDays);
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

  const genreData = data?.top_genres.items.map((g) => ({ genre: g.genre, count: g.count })) || [];
  const genreLabel =
    data?.top_genres.basis === "inventory"
      ? "Books by Genre (no borrows yet)"
      : "Most Borrowed Genres";

  return (
    <div className="space-y-6">
      <ChartCard
        title="Borrowing Activity"
        subtitle="Books borrowed vs. returned over time."
        action={
          <TrendRangeToggle value={trendDays} onChange={setTrendDays} options={TREND_OPTIONS} />
        }
        loading={loading}
        error={error}
        onRetry={load}
        isEmpty={!!data && data.borrowing_trend.every((d) => d.borrowed === 0 && d.returned === 0)}
        emptyMessage="No borrowing activity in this period yet."
        height={300}
      >
        <div style={{ height: 300 }}>
          <BorrowingTrendChart data={data?.borrowing_trend || []} />
        </div>
      </ChartCard>

      <div className="grid lg:grid-cols-2 gap-6">
        <ChartCard
          title="Book Inventory"
          subtitle="Current copies across the library."
          loading={loading}
          error={error}
          onRetry={load}
          isEmpty={
            !!data &&
            data.inventory.available_copies === 0 &&
            data.inventory.borrowed_copies === 0 &&
            data.inventory.lost_or_damaged_copies === 0
          }
          emptyMessage="No books in the catalogue yet."
        >
          <div style={{ height: 260 }}>
            <InventoryDonutChart inventory={data?.inventory} />
          </div>
        </ChartCard>

        <ChartCard
          title={genreLabel}
          loading={loading}
          error={error}
          onRetry={load}
          isEmpty={genreData.length === 0}
          emptyMessage="No genre data available yet."
        >
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={genreData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 8, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="genre"
                  width={90}
                  tick={{ fontSize: 12, fill: "#334155" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0" }} />
                <Bar dataKey="count" name="Books" fill={CHART_COLORS.indigo} radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <ChartCard
        title="Circulation"
        subtitle="Borrow requests and active loans, by type."
        loading={loading}
        error={error}
        onRetry={load}
      >
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl bg-amber-50 px-4 py-3">
            <p className="text-xs text-slate-500 uppercase tracking-wide">Pending Requests</p>
            <p className="text-xl font-bold text-slate-900 mt-1">
              {data?.circulation?.pending_requests.total ?? 0}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {data?.circulation?.pending_requests.physical ?? 0} physical ·{" "}
              {data?.circulation?.pending_requests.ebook ?? 0} e-book
            </p>
          </div>

          <div className="rounded-xl bg-purple-50 px-4 py-3">
            <p className="text-xs text-slate-500 uppercase tracking-wide">Awaiting Collection</p>
            <p className="text-xl font-bold text-slate-900 mt-1">
              {data?.circulation?.awaiting_collection ?? 0}
            </p>
          </div>

          <div className="rounded-xl bg-blue-50 px-4 py-3">
            <p className="text-xs text-slate-500 uppercase tracking-wide">Active Physical</p>
            <p className="text-xl font-bold text-slate-900 mt-1">
              {data?.circulation?.active_borrows.physical ?? 0}
            </p>
          </div>

          <div className="rounded-xl bg-emerald-50 px-4 py-3">
            <p className="text-xs text-slate-500 uppercase tracking-wide">Active E-book</p>
            <p className="text-xl font-bold text-slate-900 mt-1">
              {data?.circulation?.active_borrows.ebook ?? 0}
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-400 mt-3">
          {data?.circulation?.rejected_total ?? 0} rejected · {data?.circulation?.cancelled_total ?? 0} cancelled (all-time)
        </p>
      </ChartCard>

      <div className="grid lg:grid-cols-2 gap-6">
        <ChartCard
          title="Most Borrowed Books"
          loading={loading}
          error={error}
          onRetry={load}
          isEmpty={(data?.top_books || []).length === 0}
          emptyMessage="No borrows recorded yet."
          height={220}
        >
          <RankedList
            items={data?.top_books || []}
            primary={(b) => b.title}
            secondary={(b) => `${b.borrow_count} borrows`}
            emptyMessage="No borrows recorded yet."
          />
        </ChartCard>

        <ChartCard
          title="Most Active Members"
          loading={loading}
          error={error}
          onRetry={load}
          isEmpty={(data?.active_members || []).length === 0}
          emptyMessage="No member activity yet."
          height={220}
        >
          <RankedList
            items={data?.active_members || []}
            primary={(m) => m.full_name}
            secondary={(m) => `${m.borrow_count} books`}
            emptyMessage="No member activity yet."
          />
        </ChartCard>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <ChartCard
          title="Reservations"
          subtitle="Last 30 days"
          loading={loading}
          error={error}
          onRetry={load}
        >
          <div className="grid grid-cols-2 gap-3 mb-4">
            {Object.entries(data?.reservations.breakdown || {}).map(([status, count]) => (
              <div key={status} className="rounded-xl bg-slate-50 px-4 py-3">
                <p className="text-xs text-slate-500 uppercase tracking-wide">
                  {RESERVATION_LABELS[status] || status}
                </p>
                <p className="text-xl font-bold text-slate-900 mt-1">{count}</p>
              </div>
            ))}
          </div>

          <div style={{ height: 120 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.reservations.trend || []} margin={{ top: 4, right: 4, left: -30, bottom: 0 }}>
                <XAxis dataKey="date" hide />
                <YAxis hide allowDecimals={false} />
                <Tooltip labelFormatter={formatShortDate} contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0" }} />
                <Area
                  type="monotone"
                  dataKey="count"
                  name="Reservations"
                  stroke={CHART_COLORS.violet}
                  fill={CHART_COLORS.violet}
                  fillOpacity={0.15}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Fines & Overdue" loading={loading} error={error} onRetry={load} height={260}>
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-rose-50 px-4 py-3">
              <IndianRupee size={16} className="text-rose-600 mb-1" />
              <p className="text-xs text-slate-500">Outstanding</p>
              <p className="text-lg font-bold text-slate-900">₹{data?.fines.outstanding ?? 0}</p>
            </div>

            <div className="rounded-xl bg-emerald-50 px-4 py-3">
              <IndianRupee size={16} className="text-emerald-600 mb-1" />
              <p className="text-xs text-slate-500">Collected</p>
              <p className="text-lg font-bold text-slate-900">₹{data?.fines.collected ?? 0}</p>
            </div>

            <div className="rounded-xl bg-amber-50 px-4 py-3">
              <Users2 size={16} className="text-amber-600 mb-1" />
              <p className="text-xs text-slate-500">Members Owing</p>
              <p className="text-lg font-bold text-slate-900">{data?.fines.members_with_outstanding ?? 0}</p>
            </div>
          </div>

          <div className="mt-5">
            <p className="text-sm font-semibold text-slate-700 flex items-center gap-2 mb-3">
              <BookMarked size={16} />
              Overdue Books ({data?.overdue.count ?? 0})
            </p>

            {(data?.overdue.items || []).length === 0 ? (
              <p className="text-sm text-slate-400">No overdue books right now.</p>
            ) : (
              <div className="space-y-2">
                {data.overdue.items.slice(0, 5).map((item, i) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <span className="text-slate-700 truncate">
                      {item.book_title} <span className="text-slate-400">· {item.member_name}</span>
                    </span>
                    <span className="text-rose-600 font-semibold shrink-0 ml-3">
                      {item.days_late}d late
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </ChartCard>
      </div>
    </div>
  );
}
