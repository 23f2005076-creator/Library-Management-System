import { useContext } from "react";
import { DashboardContext } from "../context/DashboardContextObject";

export function useDashboardLayout() {
  return useContext(DashboardContext);
}
