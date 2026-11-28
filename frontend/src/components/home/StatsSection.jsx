import { useEffect, useState } from "react";

import {
  BookOpen,
  Users,
  BookMarked,
} from "lucide-react";

import { getPublicStats } from "../../api/dashboardService";

function StatsSection() {

  const [stats, setStats] = useState({
    books: 0,
    members: 0,
    borrowed: 0,
    available: 0,
    categories: 0,
  });

  useEffect(() => {

    const loadStats = async () => {

      try {

        const data = await getPublicStats();

        setStats(data);

      } catch (error) {

        console.error("Failed to load stats:", error);

      }

    };

    loadStats();

  }, []);

  const statCards = [
    {
      id: 1,
      icon: <BookOpen size={34} />,
      value: stats.books,
      label: "Books Available",
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      id: 2,
      icon: <Users size={34} />,
      value: stats.members,
      label: "Active Members",
      color: "text-green-600",
      bg: "bg-green-50",
    },
    {
      id: 3,
      icon: <BookMarked size={34} />,
      value: stats.categories,
      label: "Book Categories",
      color: "text-orange-500",
      bg: "bg-orange-50",
    },
    {
      id: 4,
      icon: <BookOpen size={34} />,
      value: stats.available,
      label: "Available Copies",
      color: "text-purple-600",
      bg: "bg-purple-50",
    },
  ];

  return (
    <section className="py-24 bg-white">

      <div className="max-w-7xl mx-auto px-6">

        <div className="text-center mb-16">

          <span className="text-blue-600 font-semibold uppercase tracking-widest">
            Our Numbers
          </span>

          <h2 className="text-4xl font-bold text-slate-900 mt-4">
            Trusted by Thousands of Readers
          </h2>

          <p className="text-slate-500 mt-4 max-w-2xl mx-auto">
            A modern digital library connecting students, professionals,
            and institutions with books and resources.
          </p>

        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">

          {statCards.map((stat) => (

            <div
              key={stat.id}
              className="
                bg-white
                rounded-3xl
                border
                border-slate-200
                shadow-sm
                hover:shadow-xl
                hover:-translate-y-2
                transition-all
                duration-300
                p-8
              "
            >

              <div
                className={`
                  ${stat.bg}
                  w-16
                  h-16
                  rounded-2xl
                  flex
                  items-center
                  justify-center
                  ${stat.color}
                `}
              >
                {stat.icon}
              </div>

              <h3 className="mt-8 text-5xl font-black text-slate-900">
                {stat.value}
              </h3>

              <p className="mt-3 text-slate-500 font-medium">
                {stat.label}
              </p>

            </div>

          ))}

        </div>

      </div>

    </section>
  );
}

export default StatsSection;