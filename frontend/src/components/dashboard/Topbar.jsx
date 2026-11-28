import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

import { useAuth } from "../../hooks/useAuth";
import NotificationBell from "../NotificationBell";



function Topbar() {
  const { user } = useAuth();

  const showNotification =

      user?.role === "member";

  const profileLink = (() => {
    switch (user?.role?.toUpperCase()) {
      case "ADMIN":
        return "/admin/profile";
      case "LIBRARIAN":
        return "/librarian/profile";
      default:
        return "/member/profile";
    }
  })();

  return (
    <header
      className="
        h-16
        bg-white
        border-b
        border-slate-200
        px-6
        flex
        items-center
        justify-between
      "
    >

      <div>

        <h2 className="text-lg font-semibold text-slate-900">

          Welcome, {user?.full_name}

        </h2>

        <p className="text-sm text-slate-500">

          Have a productive day

        </p>

      </div>

      <div className="flex items-center gap-5">


        {

            showNotification && (

                <NotificationBell/>

            )

        }

        <div className="relative group">

          <Link
            to={profileLink}
            className="
              w-11
              h-11
              rounded-full
              bg-blue-600
              text-white
              flex
              items-center
              justify-center
              font-bold
              hover:opacity-90
              transition
            "
          >
            {user?.full_name?.charAt(0)}
          </Link>

          <div
            className="
              absolute right-0 top-full mt-2 w-56
              bg-white rounded-xl shadow-xl border border-slate-200
              p-4 z-50
              opacity-0 invisible translate-y-1
              group-hover:opacity-100 group-hover:visible group-hover:translate-y-0
              transition-all duration-150
            "
          >
            <p className="font-semibold text-slate-900 truncate">
              {user?.full_name}
            </p>

            <p className="text-sm text-slate-500 truncate mt-0.5">
              {user?.email}
            </p>

            <Link
              to={profileLink}
              className="flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700 mt-3"
            >
              View Profile
              <ArrowRight size={14} />
            </Link>
          </div>

        </div>

      </div>

    </header>
  );
}

export default Topbar;
