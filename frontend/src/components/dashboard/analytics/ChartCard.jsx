import Card from "../../ui/Card";

/**
 * Shared wrapper for every analytics card: title/subtitle/action row up
 * top, then one of a skeleton (loading), a friendly error, an empty-data
 * message, or the actual chart/content - so no chart component has to
 * reimplement those states itself.
 */
function ChartCard({
  title,
  subtitle,
  action,
  loading = false,
  error = false,
  isEmpty = false,
  emptyMessage = "No data available yet.",
  onRetry,
  height = 260,
  children,
}) {
  return (
    <Card padding="md">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h3 className="text-lg font-bold text-slate-900">{title}</h3>
          {subtitle && (
            <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>
          )}
        </div>

        {action}
      </div>

      {loading ? (
        <div
          className="rounded-xl bg-slate-100 animate-pulse"
          style={{ height }}
        />
      ) : error ? (
        <div
          className="flex flex-col items-center justify-center gap-2 text-center"
          style={{ height }}
        >
          <p className="text-slate-500 text-sm">Unable to load analytics.</p>
          {onRetry && (
            <button
              onClick={onRetry}
              className="text-indigo-600 text-sm font-semibold hover:underline"
            >
              Try again
            </button>
          )}
        </div>
      ) : isEmpty ? (
        <div
          className="flex items-center justify-center text-slate-400 text-sm text-center px-6"
          style={{ height }}
        >
          {emptyMessage}
        </div>
      ) : (
        children
      )}
    </Card>
  );
}

export default ChartCard;
