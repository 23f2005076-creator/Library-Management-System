import { Routes, Route } from "react-router-dom";

import Landing from "../pages/public/Landing";
import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";
import Unauthorized from "../pages/common/Unauthorized";
import Books from "../pages/Books";
import Categories from "../pages/Categories";
import About from "../pages/About";
import PublicBookDetails from "../pages/public/PublicBookDetails";
import Contact from "../pages/public/Contact";

// Member
import MemberDashboard from "../pages/member/Dashboard";
import SearchBooks from "../pages/member/SearchBooks";
import BorrowHistory from "../pages/member/BorrowHistory";
import Reservations from "../pages/member/Reservations";
import Fines from "../pages/member/Fines";
import BookDetails from "../pages/member/BookDetails";
import MyBooks from "../pages/member/MyBooks";
import Reader from "../pages/member/Reader";

// Librarian
import LibrarianDashboard from "../pages/librarian/Dashboard";
import ManageBooks from "../pages/librarian/ManageBooks";
import IssueBooks from "../pages/librarian/IssueBooks";
import ReturnBooks from "../pages/librarian/ReturnBooks";
import ReservationManagement from "../pages/librarian/ReservationManagement";


// Admin
import AdminDashboard from "../pages/admin/Dashboard";
import Users from "../pages/admin/Users";
import Reports from "../pages/admin/Reports";
import Settings from "../pages/admin/Settings";
import Messages from "../pages/admin/Messages";

import ChangePassword from "../pages/common/ChangePassword";
import Profile from "../components/common/Profile";


import ProtectedRoute from "./ProtectedRoute";

export default function AppRoutes() {
  return (
    <Routes>

      {/* Public */}
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/books" element={<Books/>} />
      <Route path="/books/:id" element={<PublicBookDetails/>} />
      <Route path="/categories" element={<Categories/>} />
      <Route path="/about" element={<About/>} />
      <Route path="/contact" element={<Contact/>} />

      {/* Member */}
      <Route
        path="/member/dashboard"
        element={
          <ProtectedRoute allowedRoles={["MEMBER"]}>
            <MemberDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/member/search-books"
        element={
          <ProtectedRoute allowedRoles={["MEMBER"]}>
            <SearchBooks />
          </ProtectedRoute>
        }
      />

      <Route
        path="/member/book-details/:id"
        element={
          <ProtectedRoute allowedRoles={["MEMBER"]}>
            <BookDetails />
          </ProtectedRoute>
        }
      />

      <Route
        path="/member/borrow-history"
        element={
          <ProtectedRoute allowedRoles={["MEMBER"]}>
            <BorrowHistory />
          </ProtectedRoute>
        }
      />

      <Route
        path="/member/my-books"
        element={
          <ProtectedRoute allowedRoles={["MEMBER"]}>
            <MyBooks />
          </ProtectedRoute>
        }
      />

      <Route
        path="/member/reader/:bookId"
        element={
          <ProtectedRoute allowedRoles={["MEMBER"]}>
            <Reader />
          </ProtectedRoute>
        }
      />

      <Route
        path="/member/reservations"
        element={
          <ProtectedRoute allowedRoles={["MEMBER"]}>
            <Reservations />
          </ProtectedRoute>
        }
      />

      <Route
        path="/member/fines"
        element={
          <ProtectedRoute allowedRoles={["MEMBER"]}>
            <Fines />
          </ProtectedRoute>
        }
      />

      <Route
        path="/member/profile"
        element={
          <ProtectedRoute allowedRoles={["MEMBER"]}>
            <Profile />
          </ProtectedRoute>
        }
      />

      {/* Librarian */}
      <Route
        path="/librarian/dashboard"
        element={
          <ProtectedRoute allowedRoles={["LIBRARIAN"]}>
            <LibrarianDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/librarian/manage-books"
        element={
          <ProtectedRoute allowedRoles={["LIBRARIAN"]}>
            <ManageBooks />
          </ProtectedRoute>
        }
      />

      <Route
        path="/librarian/issue-books"
        element={
          <ProtectedRoute allowedRoles={["LIBRARIAN"]}>
            <IssueBooks />
          </ProtectedRoute>
        }
      />

      <Route
        path="/librarian/return-books"
        element={
          <ProtectedRoute allowedRoles={["LIBRARIAN"]}>
            <ReturnBooks />
          </ProtectedRoute>
        }
      />

      <Route
        path="/librarian/reservation-management"
        element={
          <ProtectedRoute allowedRoles={["LIBRARIAN"]}>
            <ReservationManagement />
          </ProtectedRoute>
        }
      />

      <Route
        path="/librarian/profile"
        element={
          <ProtectedRoute allowedRoles={["LIBRARIAN"]}>
            <Profile />
          </ProtectedRoute>
        }
      />

      {/* Admin */}
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/users"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <Users />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/reports"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <Reports />
          </ProtectedRoute>
        }
      />

       <Route path="/admin/settings"
          element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                  <Settings />
              </ProtectedRoute>
          }
      />

      <Route
        path="/admin/messages"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <Messages />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/profile"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <Profile />
          </ProtectedRoute>
        }
      />

      <Route
          path="/change-password"
          element={<ChangePassword />}
      />

      <Route path="/unauthorized" element={<Unauthorized />} />

    </Routes>
  );
}