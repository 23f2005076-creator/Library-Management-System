import Card from "../ui/Card";

function StatCard({
    title,
    value,
    icon,
    color = "text-blue-600",
    bg = "bg-blue-50",
}) {

    return (

        <Card padding="sm">

            <div className="flex items-center gap-4">

                <div className={`shrink-0 w-11 h-11 rounded-lg flex items-center justify-center ${bg} ${color}`}>

                    {icon}

                </div>

                <div className="min-w-0">

                    <p className="text-sm text-slate-500 truncate">
                        {title}
                    </p>

                    <h2 className="text-2xl font-semibold text-slate-900 mt-0.5">
                        {value}
                    </h2>

                </div>

            </div>

        </Card>

    );

}

export default StatCard;
