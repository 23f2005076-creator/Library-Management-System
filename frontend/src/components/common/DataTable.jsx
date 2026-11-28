import Card from "../ui/Card";

const ALIGN_CLASSES = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

function DataTable({

  columns,

  data,

  renderActions,

  keyField = "id",

  emptyMessage = "No records found.",

  emptyIcon: EmptyIcon,

  loading = false,

}) {

  const columnCount = columns.length + (renderActions ? 1 : 0);

  return (

    <Card padding="sm" className="overflow-hidden">

      <div className="overflow-x-auto">

        <table className="w-full border-collapse text-left text-sm">

          <thead>

            <tr className="border-b border-slate-200 bg-slate-50/80">

              {columns.map((column) => (

                <th
                  key={column.key}
                  className={`px-5 py-3.5 font-semibold text-slate-500 text-xs uppercase tracking-wider ${
                    ALIGN_CLASSES[column.align] || ALIGN_CLASSES.left
                  }`}
                >
                  {column.title}
                </th>

              ))}

              {renderActions && (

                <th className="px-5 py-3.5 font-semibold text-slate-500 text-xs uppercase tracking-wider text-right">
                  Actions
                </th>

              )}

            </tr>

          </thead>

          <tbody className="divide-y divide-slate-100">

            {loading ? (

              <tr>
                <td colSpan={columnCount} className="px-5 py-14 text-center text-slate-400">
                  Loading...
                </td>
              </tr>

            ) : data.length === 0 ? (

              <tr>
                <td colSpan={columnCount} className="px-5 py-14">
                  <div className="flex flex-col items-center justify-center gap-2 text-slate-400">
                    {EmptyIcon && <EmptyIcon size={28} strokeWidth={1.5} />}
                    <p className="text-sm">{emptyMessage}</p>
                  </div>
                </td>
              </tr>

            ) : (

              data.map((row) => (

                <tr
                  key={row[keyField]}
                  className="transition-colors duration-150 hover:bg-slate-50"
                >

                  {columns.map((column) => (

                    <td
                      key={column.key}
                      className={`px-5 py-3.5 ${column.className || "text-slate-500"} ${
                        ALIGN_CLASSES[column.align] || ALIGN_CLASSES.left
                      }`}
                    >

                      {column.render
                        ? column.render(row)
                        : row[column.key]}

                    </td>

                  ))}

                  {renderActions && (

                    <td className="px-5 py-3.5">

                      <div className="flex items-center justify-end gap-2">
                        {renderActions(row)}
                      </div>

                    </td>

                  )}

                </tr>

              ))

            )}

          </tbody>

        </table>

      </div>

    </Card>

  );

}

export default DataTable;
