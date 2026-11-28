export default function QuickActionCard({
    title,
    description,
    icon,
    onClick,
}) {
    return (
        <div
            onClick={onClick}
            className="
                bg-white
                rounded-xl
                border
                border-slate-200
                shadow-sm
                p-5
                cursor-pointer
                hover:shadow-md
                hover:border-slate-300
                transition-shadow
                duration-150
            "
        >
            {icon && (
                <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
                    {icon}
                </div>
            )}

            <h3 className="font-semibold text-slate-900">
                {title}
            </h3>

            <p className="text-sm text-slate-500 mt-1">
                {description}
            </p>
        </div>
    );
}
