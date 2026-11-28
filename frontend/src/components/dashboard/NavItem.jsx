import { NavLink } from "react-router-dom";
import { useDashboardLayout } from "../../hooks/useDashboardLayout";



function NavItem({ to, icon, label, badge }) {


    const { collapsed } = useDashboardLayout();


  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `
        flex items-center gap-3
        px-4 py-3
        rounded-xl
        transition-all
        duration-200
        font-medium
        relative

        ${
          isActive
            ? "bg-blue-600 text-white shadow-md"
            : "text-slate-600 hover:bg-slate-100 hover:text-blue-600"
        }
        `
      }
    >
      <span className="relative shrink-0">
        {icon}

        {!!badge && collapsed && (
          <span className="absolute -top-1.5 -right-1.5 w-2.5 h-2.5 rounded-full bg-red-500" />
        )}
      </span>

      {
        !collapsed && (

            <span className="flex-1 flex items-center justify-between gap-2">

            {label}

            {!!badge && (
              <span className="min-w-5 h-5 px-1 rounded-full bg-red-500 text-white text-xs flex items-center justify-center">
                {badge > 9 ? "9+" : badge}
              </span>
            )}

            </span>

        )
        }
    </NavLink>
  );
}

export default NavItem;