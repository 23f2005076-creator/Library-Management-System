import axios from "axios";

// TEMPORARY: pointed at 8001, not the usual 8000. Port 8000 has an
// orphaned OS-level socket on this machine (still bound to a process
// that no longer exists - confirmed via taskkill/PowerShell/WMI/kill,
// all agreeing there's nothing to kill) that a plain process restart
// can't clear. Once a machine restart frees port 8000 again, revert
// this back to 8000 and stop the standalone --port 8001 backend.
export const API_BASE_URL = "http://127.0.0.1:8001/api/v1";
export const SERVER_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, "");

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        "Content-Type": "application/json",
    },
});

api.interceptors.request.use(
    (config) => {

        const token = localStorage.getItem("access_token");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;

    },

    (error) => Promise.reject(error)
);

// A 401 on an already-authenticated request means the session itself is
// no longer valid (deactivated account, or - see
// app/dependencies/auth.py get_current_user - maintenance mode ending a
// member/librarian's session immediately rather than waiting for their
// token to expire). AuthContext listens for this and calls its own
// logout(), so every open tab/page reacts the same way regardless of
// which API call happened to hit the 401 first.
let forcedLogoutInFlight = false;

api.interceptors.response.use(
    (response) => response,

    (error) => {
        const status = error.response?.status;
        const url = error.config?.url || "";
        const hadToken = !!localStorage.getItem("access_token");
        const isAuthEndpoint = url.includes("/auth/login") || url.includes("/auth/register");

        if (status === 401 && hadToken && !isAuthEndpoint && !forcedLogoutInFlight) {
            forcedLogoutInFlight = true;

            window.dispatchEvent(
                new CustomEvent("auth:forced-logout", {
                    detail: error.response?.data?.detail || "Your session has ended.",
                })
            );

            setTimeout(() => {
                forcedLogoutInFlight = false;
            }, 1000);
        }

        return Promise.reject(error);
    }
);

export default api;