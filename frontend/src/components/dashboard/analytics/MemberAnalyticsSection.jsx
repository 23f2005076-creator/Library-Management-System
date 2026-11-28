import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { BookOpen, AlertTriangle } from "lucide-react";

import { getMemberAnalytics } from "../../../services/dashboardService";

import ChartCard from "./ChartCard";
import { CHART_COLORS } from "./chartColors";

function SummaryTile({ label, value }) {
  return (
    <div className="rounded-xl bg-slate-50 px-4 py-3 text-center">
      <p className="text-2xl font-bold text-slate-900">{value}</p>
      <p className="text-xs text-slate-500 mt-1">{label}</p>
    </div>
  );
}

function ProgressRow({ book }) {
  return (
    <div>
      <div className="flex items-center justify-between text-sm mb-1.5">
        <span className="text-slate-800 font-medium truncate">{book.title}</span>
        <span className="text-slate-500 shrink-0 ml-3">{book.progress_percentage}%</span>
      </div>

      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-600"
          style={{ width: `${book.progress_percentage}%` }}
        />
      </div>
    </div>
  );
}

export default function MemberAnalyticsSection() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);

    try {
      const result = await getMemberAnalytics();
      setData(result);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const hasActivity = !!data && data.borrowing_activity.some((m) => m.count > 0);

  return (
    <div className="space-y-6">
      {data?.continue_reading && (
        <ChartCard title="Continue Reading" height={140}>
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex-1 min-w-0">
              <p className="font-display text-lg font-bold text-slate-900 truncate">
                {data.continue_reading.title}
              </p>

              <p className="text-sm text-slate-500 mt-1">
                Page {data.continue_reading.current_page} of {data.continue_reading.total_pages}
              </p>

              <div className="h-2 rounded-full bg-slate-100 overflow-hidden mt-3 max-w-sm">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-600"
                  style={{ width: `${data.continue_reading.progress_percentage}%` }}
                />
              </div>
            </div>

            <Link
              to={`/member/reader/${data.continue_reading.book_id}`}
              className="
                shrink-0 inline-flex items-center gap-2 px-6 py-3 rounded-2xl
                bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-semibold
                shadow-lg hover:opacity-95 transition
              "
            >
              <BookOpen size={18} />
              Continue Reading
            </Link>
          </div>
        </ChartCard>
      )}

      <ChartCard title="My Reading Summary" loading={loading} error={error} onRetry={load} height={100}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <SummaryTile label="Books Read" value={data?.summary.books_read ?? 0} />
          <SummaryTile label="Currently Reading" value={data?.summary.currently_reading_count ?? 0} />
          <SummaryTile label="Completed E-books" value={data?.summary.completed_ebooks ?? 0} />
          <SummaryTile label="Avg. Progress" value={`${data?.summary.total_progress_percentage ?? 0}%`} />
        </div>
      </ChartCard>

      <ChartCard
        title="My Borrowing Activity"
        subtitle="Last 6 months"
        loading={loading}
        error={error}
        onRetry={load}
        isEmpty={!hasActivity}
        emptyMessage="No borrows in the last 6 months."
      >
        <div style={{ height: 220 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data?.borrowing_activity || []} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={{ stroke: "#e2e8f0" }} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0" }} />
              <Bar dataKey="count" name="Books Borrowed" fill={CHART_COLORS.indigo} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <div className="grid lg:grid-cols-2 gap-6">
        <ChartCard
          title="Currently Reading"
          loading={loading}
          error={error}
          onRetry={load}
          isEmpty={(data?.currently_reading || []).length === 0}
          emptyMessage="You haven't started any e-books yet."
          height={200}
        >
          <div className="space-y-4">
            {(data?.currently_reading || []).map((book) => (
              <ProgressRow key={book.book_id} book={book} />
            ))}
          </div>
        </ChartCard>

        <ChartCard
          title="Due Soon"
          loading={loading}
          error={error}
          onRetry={load}
          isEmpty={(data?.due_items || []).length === 0}
          emptyMessage="Nothing due - you're all caught up."
          height={200}
        >
          <div className="space-y-3">
            {(data?.due_items || []).slice(0, 5).map((item) => (
              <div key={item.book_id} className="flex items-center justify-between text-sm">
                <span className="text-slate-800 truncate">{item.title}</span>

                {item.is_overdue ? (
                  <span className="flex items-center gap-1 text-rose-600 font-semibold shrink-0 ml-3">
                    <AlertTriangle size={14} />
                    Overdue by {Math.abs(item.days_until_due)}d
                  </span>
                ) : (
                  <span className="text-slate-500 shrink-0 ml-3">
                    Due in {item.days_until_due}d
                  </span>
                )}
              </div>
            ))}
          </div>
        </ChartCard>
      </div>
    </div>
  );
}
