import { useContext } from "react";
import { SettingsContext } from "../context/SettingsContextObject";

export function useSettings() {
  return useContext(SettingsContext);
}
