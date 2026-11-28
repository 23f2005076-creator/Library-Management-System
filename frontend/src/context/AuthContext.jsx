import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { getCurrentUser } from "../services/authService";
import { AuthContext } from "./AuthContextObject";

export function AuthProvider({ children }) {

  const [user, setUser] = useState(() => {

    const savedUser = localStorage.getItem("user");

    return savedUser
      ? JSON.parse(savedUser)
      : null;

  });

  const [token, setToken] = useState(
    localStorage.getItem("access_token") || null
  );

  const [loading, setLoading] = useState(true);

  useEffect(() => {

    const fetchUser = async () => {

      if (!token) {
        setLoading(false);
        return;
      }

      try {

        const currentUser = await getCurrentUser();

        setUser(currentUser);

      } catch {

        localStorage.removeItem("access_token");

        setToken(null);

        setUser(null);

        localStorage.removeItem("user");

      } finally {

        setLoading(false);

      }

    };

    fetchUser();

  }, [token]);

  const login = (jwtToken, userData) => {

    localStorage.setItem(
      "access_token",
      jwtToken
    );

    localStorage.setItem(
      "user",
      JSON.stringify(userData)
    );

    setToken(jwtToken);

    setUser(userData);

  };
const updateUser = (partialUser) => {

  setUser((prev) => {

    const next = { ...prev, ...partialUser };

    localStorage.setItem("user", JSON.stringify(next));

    return next;

  });

};

const logout = () => {

  localStorage.removeItem("access_token");

  localStorage.removeItem("user");

  setToken(null);

  setUser(null);
    setLoading(false);


};

  // Fired by the axios response interceptor (api/axios.js) whenever an
  // authenticated request comes back 401 - covers both "your account was
  // deactivated" and "maintenance mode just ended your session" without
  // waiting for the token to expire or the user to refresh the page.
  useEffect(() => {
    const handleForcedLogout = (event) => {
      logout();
      toast.error(event.detail || "You have been signed out.");
    };

    window.addEventListener("auth:forced-logout", handleForcedLogout);

    return () => window.removeEventListener("auth:forced-logout", handleForcedLogout);
  }, []);



  const isAuthenticated =
    !!token && !!user;

  return (

    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        logout,
        updateUser,
        loading,
        isAuthenticated,
      }}
    >

      {children}

    </AuthContext.Provider>

  );

}