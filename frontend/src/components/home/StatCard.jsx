function StatCard({
    icon,
    value,
    label,
    color
}) {
    return (

        <div
            className="
            bg-white
            rounded-3xl
            shadow-lg
            p-8
            hover:-translate-y-2
            hover:shadow-2xl
            transition-all
            duration-300"
        >

            <div className={color}>
                {icon}
            </div>

            <h2 className="text-4xl font-bold mt-4">

                {value}

            </h2>

            <p className="text-gray-500 mt-2">

                {label}

            </p>

        </div>

    );
}

export default StatCard;