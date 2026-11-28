import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from "recharts";
import { CHART_COLORS } from "./chartColors";

function InventoryDonutChart({ inventory }) {
  const data = [
    { name: "Available", value: inventory.available_copies, color: CHART_COLORS.emerald },
    { name: "Borrowed", value: inventory.borrowed_copies, color: CHART_COLORS.indigo },
    { name: "Lost/Damaged", value: inventory.lost_or_damaged_copies, color: CHART_COLORS.rose },
  ].filter((slice) => slice.value > 0);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          innerRadius="55%"
          outerRadius="85%"
          paddingAngle={2}
        >
          {data.map((slice) => (
            <Cell key={slice.name} fill={slice.color} stroke="white" strokeWidth={2} />
          ))}
        </Pie>

        <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0" }} />
        <Legend wrapperStyle={{ fontSize: 13 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export default InventoryDonutChart;
