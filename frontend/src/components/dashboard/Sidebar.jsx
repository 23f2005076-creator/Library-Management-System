import {
  LayoutDashboard,
  Search,
  History,
  Bookmark,
  IndianRupee,
  User,
  BookOpen,
  ClipboardList,
  ClipboardCheck,
  Users,
  Settings,
  LogOut,
  MessageSquareText,
} from "lucide-react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";

import { useDashboardLayout } from "../../hooks/useDashboardLayout";
import { Link } from "react-router-dom";

import NavItem from "./NavItem";
import BrandMark from "../common/BrandMark";

import { useAuth } from "../../hooks/useAuth";
import { useSettings } from "../../hooks/useSettings";
import { useMessages } from "../../hooks/useMessages";

function Sidebar() {
  const { user, logout } = useAuth();
  const { libraryName } = useSettings();
  const { unreadCount } = useMessages();
  const role = user?.role?.toUpperCase();
  const {
    collapsed,
    toggleSidebar,
    } = useDashboardLayout();

  let menu;

  if (role === "ADMIN") {
    menu = [
      {
        label: "Dashboard",
        to: "/admin/dashboard",
        icon: <LayoutDashboard size={20} />,
      },
      {
        label: "Users",
        to: "/admin/users",
        icon: <Users size={20} />,
      },
      {
        label: "Reports",
        to: "/admin/reports",
        icon: <ClipboardList size={20} />,
      },
      {
        label: "Messages",
        to: "/admin/messages",
        icon: <MessageSquareText size={20} />,
        badge: unreadCount,
      },
      {
        label: "Settings",
        to: "/admin/settings",
        icon: <Settings size={20} />,
      },
      {
        label: "Profile",
        to: "/admin/profile",
        icon: <User size={20} />,
      },
    ];
  }

  else if (role === "LIBRARIAN") {
    menu = [
      {
        label: "Dashboard",
        to: "/librarian/dashboard",
        icon: <LayoutDashboard size={20} />,
      },
      {
        label: "Manage Books",
        to: "/librarian/manage-books",
        icon: <BookOpen size={20} />,
      },
      {
        label: "Issue Books",
        to: "/librarian/issue-books",
        icon: <ClipboardCheck size={20} />,
      },
      {
        label: "Return Books",
        to: "/librarian/return-books",
        icon: <History size={20} />,
      },
      {
        label: "Reservations",
        to: "/librarian/reservation-management",
        icon: <Bookmark size={20} />,
      },
      {
        label: "Profile",
        to: "/librarian/profile",
        icon: <User size={20} />,
      },
    ];
  }

  else {
    menu = [
      {
        label: "Dashboard",
        to: "/member/dashboard",
        icon: <LayoutDashboard size={20} />,
      },
      {
        label: "Search Books",
        to: "/member/search-books",
        icon: <Search size={20} />,
      },
      {
        label: "My Books",
        to: "/member/my-books",
        icon: <BookOpen size={20} />,
      },
      {
        label: "Borrow History",
        to: "/member/borrow-history",
        icon: <History size={20} />,
      },
      {
        label: "Reservations",
        to: "/member/reservations",
        icon: <Bookmark size={20} />,
      },
      {
        label: "Fines",
        to: "/member/fines",
        icon: <IndianRupee size={20} />,
      },
      {
        label: "Profile",
        to: "/member/profile",
        icon: <User size={20} />,
      },
    ];
  }

  return (
    <aside
    className={`
        ${
        collapsed
            ? "w-24"
            : "w-72"
        }
        h-screen
        shrink-0
        overflow-y-auto
        border-r
        bg-white
        flex
        flex-col
        transition-all
        duration-300
    `}
    >

      <Link
        to="/"
        className="flex justify-center items-center gap-3 py-6"
      >
        <div className="w-9 h-9 shrink-0 rounded-lg bg-blue-600 flex items-center justify-center">
          <BrandMark size={18} className="text-white" />
        </div>

        {!collapsed && (
          <span className="text-xl font-semibold text-slate-900">
            {libraryName}
          </span>
        )}
      </Link>

      <button
        onClick={toggleSidebar}
        className="
            mx-auto
            mb-4
            w-10
            h-10
            rounded-lg
            bg-slate-100
            hover:bg-slate-200
            flex
            items-center
            justify-center
            transition
        "
        >

        {collapsed
            ? <PanelLeftOpen />
            : <PanelLeftClose />
        }

        </button>

      <nav className="flex-1 px-5 space-y-2">

        {menu.map((item) => (
          <NavItem
            key={item.label}
            {...item}
          />
        ))}

      </nav>

      <div className="p-5">

        <button
          onClick={logout}
          className={`
            flex
            items-center
            ${collapsed ? "justify-center" : "justify-start gap-3"}
            w-full
            rounded-xl
            bg-red-50
            text-red-600
            py-3
            px-4
            hover:bg-red-100
            transition-all
            duration-300
          `}
        >
          <LogOut size={20} />

          {!collapsed && "Logout"}

        </button>

      </div>

    </aside>
  );
}

export default Sidebar;