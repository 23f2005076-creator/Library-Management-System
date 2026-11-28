import { useEffect, useState } from "react";
import { Search, ArrowRight, BookOpen, Users } from "lucide-react";
import { getPublicStats } from "../../api/dashboardService";
import { useNavigate,Link } from "react-router-dom";
import { useSettings } from "../../hooks/useSettings";



function HeroSection() {
  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  const { libraryName } = useSettings();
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
              console.error("Failed to load dashboard stats:", error);
          }
      };

      loadStats();
  }, []);

  return (
    <section className="relative bg-gradient-to-b from-white to-slate-50 pt-24 pb-32 overflow-hidden">

      {/* Background Mesh */}

      <div className="absolute -top-40 left-0 w-[500px] h-[500px] rounded-full bg-indigo-200 glow-orb animate-mesh" />

      <div className="absolute bottom-0 right-0 w-[450px] h-[450px] rounded-full bg-cyan-200 glow-orb animate-mesh" style={{ animationDelay: "-6s" }} />

      <div className="absolute top-1/3 right-1/4 w-[300px] h-[300px] rounded-full bg-violet-200 glow-orb animate-mesh" style={{ animationDelay: "-3s" }} />

      <div className="relative max-w-7xl mx-auto px-8 grid lg:grid-cols-2 gap-24 items-center">

        {/* LEFT */}

        <div>

          <h1 className="font-display text-6xl lg:text-7xl font-black tracking-tight text-slate-900 leading-tight">

            Discover

            <br />

            Your Next

            <span className="text-gradient">

              {" "}Favorite Book

            </span>

          </h1>

          <p className="mt-8 max-w-xl text-xl leading-9 text-slate-600">

            Search thousands of books, reserve them online,
            borrow instantly and manage your complete
            library journey from anywhere.

          </p>

          {/* Search */}

          <div className="mt-10 flex items-center rounded-2xl border border-gray-200 bg-white shadow-lg">

            <Search
              className="ml-6 text-slate-400"
              size={22}
            />

            <input
              className="flex-1 bg-transparent px-4 py-5 outline-none text-lg"
              placeholder="Search books, authors or ISBN..."
              value={search}

              onChange={(e)=>setSearch(e.target.value)}
            />

            <button

              onClick={() => {

                  if (!search.trim()) return;

                  navigate(`/books?search=${encodeURIComponent(search)}`);

              }}

              className="
              mr-2
              rounded-xl
              bg-gradient-to-r from-indigo-600 to-violet-600
              px-6
              py-4
              text-white
              font-medium
              hover:opacity-95
              transition
              "

              >

              Search

              </button>

          </div>

          {/* Buttons */}

          <div className="mt-10 flex gap-4">

            <Link
              to="/books"
              className="
                rounded-xl
                bg-slate-900
                px-8
                py-4
                text-white
                font-semibold
                flex
                items-center
                gap-2
                hover:bg-black
                transition
              "
            >
              Browse Books

              <ArrowRight size={18} />
            </Link>

            <Link
              to="/categories"
              className="
                rounded-xl
                border
                border-slate-300
                px-8
                py-4
                font-semibold
                hover:bg-slate-100
                transition
                inline-flex
                items-center
                justify-center
              "
            >
              Explore Library
            </Link>

          </div>

        </div>

        {/* RIGHT */}

        <div className="flex justify-center">

          <div
            className="
              w-full
              max-w-md
              rounded-3xl
              border
              border-slate-200
              glass
              shadow-2xl
              p-8
              animate-float
            "
          >

            <div className="flex items-center gap-4">

              <div className="rounded-2xl bg-gradient-to-br from-indigo-100 to-violet-100 p-4">

                <BookOpen
                  className="text-indigo-600"
                  size={32}
                />

              </div>

              <div>

                <h2 className="text-2xl font-bold">

                  {libraryName}

                </h2>

                <p className="text-slate-500">

                  Smart Library Platform

                </p>

              </div>

            </div>

            {/* Divider */}

            <div className="my-8 h-px bg-slate-200"></div>

            {/* Stats */}

            <div className="space-y-6">

              <div className="flex items-center justify-between">

                <div className="flex items-center gap-4">

                  <BookOpen className="text-indigo-600" />

                  <span>Books Available</span>

                </div>

                <span className="font-bold text-xl">

                  {stats.books}

                </span>

              </div>

              <div className="flex items-center justify-between">

                <div className="flex items-center gap-4">

                  <Users className="text-green-600" />

                  <span>Members</span>

                </div>

                <span className="font-bold text-xl">

                  {stats.members}

                </span>

              </div>

              <div className="flex items-center justify-between">

                <div className="flex items-center gap-4">

                    <BookOpen className="text-indigo-600" />

                    <span>Categories</span>

                </div>

                <span className="font-bold text-xl">

                    {stats.categories}

                </span>

              </div>


            </div>

            {/* Bottom Card */}

            <div className="mt-10 rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-violet-950 p-6 text-white">

              <h3 className="text-3xl font-bold">

                24 / 7

              </h3>

              <p className="mt-2 text-slate-300">

                Access books anytime from anywhere.

              </p>

            </div>

          </div>

        </div>

      </div>

    </section>
  );
}

export default HeroSection;