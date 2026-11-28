import { useState } from "react";
import { DashboardContext } from "./DashboardContextObject";

export function DashboardProvider({ children }) {

  const [collapsed, setCollapsed] = useState(false);

  const toggleSidebar = () => {
    setCollapsed((prev) => !prev);
  };

  return (
    <DashboardContext.Provider
      value={{
        collapsed,
        toggleSidebar,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
}