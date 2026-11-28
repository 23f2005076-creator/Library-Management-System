import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

import { CHART_COLORS, formatShortDate } from "./chartColors";

function BorrowingTrendChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />

        <XAxis
          dataKey="date"
          tickFormatter={formatShortDate}
          tick={{ fontSize: 12, fill: "#64748b" }}
          axisLine={{ stroke: "#e2e8f0" }}
          tickLine={false}
        />

        <YAxis
          allowDecimals={false}
          tick={{ fontSize: 12, fill: "#64748b" }}
          axisLine={false}
          tickLine={false}
        />

        <Tooltip
          labelFormatter={formatShortDate}
          contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0" }}
        />

        <Legend wrapperStyle={{ fontSize: 13 }} />

        <Line
          type="monotone"
          dataKey="borrowed"
          name="Borrowed"
          stroke={CHART_COLORS.indigo}
          strokeWidth={2.5}
          dot={false}
          activeDot={{ r: 5 }}
        />

        <Line
          type="monotone"
          dataKey="returned"
          name="Returned"
          stroke={CHART_COLORS.emerald}
          strokeWidth={2.5}
          dot={false}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export default BorrowingTrendChart;
