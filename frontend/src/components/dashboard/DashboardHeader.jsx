function DashboardHeader({
  title = "Dashboard",
  subtitle,
}) {

  return (

    <div className="flex items-center justify-between pb-6 border-b border-slate-200">

      <div>

        <h1 className="text-xl font-semibold text-slate-900">
          {title}
        </h1>

        {subtitle && (
          <p className="text-sm text-slate-500 mt-1">
            {subtitle}
          </p>
        )}

      </div>

    </div>

  );

}

export default DashboardHeader;
