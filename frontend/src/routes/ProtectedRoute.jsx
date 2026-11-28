import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import FullScreenLoader from "../components/ui/FullScreenLoader";
function ProtectedRoute({
  children,
  allowedRoles = [],
}) {

  const {
    user,
    loading,
    isAuthenticated,
  } = useAuth();

  if (loading) {
        return <FullScreenLoader />;
    }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (
    allowedRoles.length > 0 &&
    !allowedRoles.includes(user?.role?.toUpperCase())
  ) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
}

export default ProtectedRoute;