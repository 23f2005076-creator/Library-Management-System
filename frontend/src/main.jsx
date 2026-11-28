import ReactDOM from "react-dom/client";

import { BrowserRouter } from "react-router-dom";
import { ToastContainer } from "react-toastify";

import { AuthProvider } from "./context/AuthContext";
import { SettingsProvider } from "./context/SettingsContext";
import { MessagesProvider } from "./context/MessagesContext";

import App from "./App";

import "./index.css";
import "react-toastify/dist/ReactToastify.css";

ReactDOM.createRoot(
  document.getElementById("root")
).render(

  <BrowserRouter>

    <SettingsProvider>

      <AuthProvider>

        <MessagesProvider>

          <App />

          <ToastContainer
            position="top-right"
            autoClose={3000}
          />

        </MessagesProvider>

      </AuthProvider>

    </SettingsProvider>

  </BrowserRouter>

);