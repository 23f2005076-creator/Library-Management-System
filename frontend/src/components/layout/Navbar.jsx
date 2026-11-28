import { Menu, ArrowRight } from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useSettings } from "../../hooks/useSettings";
import BrandMark from "../common/BrandMark";


function Navbar() {

  const navigate = useNavigate();
  const {
    user,
    logout,
    isAuthenticated,
  } = useAuth();
  const { libraryName } = useSettings();

  const getDashboardLink = () => {
    switch (user?.role?.toUpperCase()) {
      case "ADMIN":
        return "/admin/dashboard";

      case "LIBRARIAN":
        return "/librarian/dashboard";

      default:
        return "/member/dashboard";
    }
  };

  const navItems = [
    { name: "Home", path: "/" },
    { name: "Books", path: "/books" },
    { name: "Categories", path: "/categories" },
    { name: "About", path: "/about" },
  ];

  return (
    <header className="fixed top-0 left-0 w-full z-50 glass border-b border-slate-200/70 shadow-sm">



        <div className="
          h-20
          flex
          items-center
          px-8
        ">

          {/* Logo */}

          <Link
            to="/"
            className="flex items-center gap-4 shrink-0"
          >
            <div
              className="
                relative
                w-14
                h-14
                rounded-2xl
                bg-gradient-to-br
                from-indigo-600
                via-violet-600
                to-cyan-500
                flex
                items-center
                justify-center
                shadow-lg
                shadow-indigo-500/30
                transition
                hover:rotate-6
                hover:scale-105
              "
            >
              <BrandMark
                size={28}
                className="text-white"
              />
            </div>

            <div>

              <h1 className="font-display text-3xl font-black text-gradient tracking-tight">
                {libraryName}
              </h1>

              <p className="text-sm text-gray-500">
                Modern Library
              </p>

            </div>

          </Link>

          {/* Navigation */}

          <nav className="
              hidden
              lg:flex
              flex-1
              justify-center
              items-center
              gap-12
          ">

            {navItems.map((item) => (

              <NavLink
                key={item.name}
                to={item.path}
                className={({ isActive }) =>
                  `
                    relative
                    font-semibold
                    text-lg
                    transition-all
                    duration-300
                    ${
                      isActive
                        ? "text-indigo-600"
                        : "text-slate-600 hover:text-indigo-600"
                    }
                  `
                }
              >
                {item.name}

                <span
                  className="
                    absolute
                    left-0
                    -bottom-2
                    w-0
                    h-[3px]
                    rounded-full
                    bg-indigo-600
                    transition-all
                    duration-300
                    group-hover:w-full
                  "
                />

              </NavLink>

            ))}

          </nav>

          {/* Right Side */}

          <div
            className="
              hidden
              lg:flex
              items-center
              gap-4
              ml-auto
            "
          >

            {!isAuthenticated ? (

              <>
                  <Link
                    to="/login"
                    className="
                    px-8
                    py-3
                    rounded-full
                    border
                    border-slate-300
                    text-slate-700
                    font-semibold
                    hover:border-indigo-500
                    hover:text-indigo-600
                    hover:bg-indigo-50
                    transition-all
                  "
                  >
                  
                    Login
                    
                  </Link>

                <Link
                  to="/register"
                  className="
                    flex
                    items-center
                    gap-2
                    px-8
                    py-3
                    rounded-2xl
                    bg-gradient-to-r
                    from-indigo-600
                    to-violet-600
                    text-white
                    font-semibold
                    shadow-lg
                    hover:opacity-90
                    transition-all
                  "
                >
                  Register

                  <ArrowRight size={18} />

                </Link>

              </>

            ) : (

              <>

                <Link
                  to={getDashboardLink()}
                  className="
                    px-7
                    py-3
                    rounded-2xl
                    bg-gradient-to-r
                    from-indigo-600
                    to-violet-600
                    text-white
                    font-semibold
                    shadow-lg
                    hover:-translate-y-1
                    transition-all
                  "
                >
                  Dashboard
                </Link>

                <button
                  onClick={() => {

                    logout();

                    navigate("/");

                  }}
                  className="
                    px-7
                    py-3
                    rounded-2xl
                    border
                    border-red-300
                    text-red-600
                    font-semibold
                    hover:bg-red-50
                    transition-all
                  "
                >
                  Logout
                </button>

              </>

            )}

          </div>

          {/* Mobile */}

          <button
            className="
              lg:hidden
              ml-auto
              w-12
              h-12
              rounded-2xl
              bg-gray-100
              flex
              items-center
              justify-center
            "
          >
            <Menu size={26} />
          </button>

        </div>

      

    </header>
  );
}

export default Navbar;