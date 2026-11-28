import { useCallback, useEffect, useState } from "react";
import { getPublicSettings } from "../services/settingsService";
import { SettingsContext } from "./SettingsContextObject";

const DEFAULT_LIBRARY_NAME = "LibHub";

export function SettingsProvider({ children }) {

  const [libraryName, setLibraryName] = useState(DEFAULT_LIBRARY_NAME);
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  const refreshSettings = useCallback(async () => {

    try {

      const data = await getPublicSettings();

      if (data?.library_name) {
        setLibraryName(data.library_name);
      }

      // Backend-enforced (app.dependencies.maintenance) - this only
      // controls what's *shown*. Stored here (not localStorage) so a
      // refresh always reflects the database's current value.
      setMaintenanceMode(Boolean(data?.maintenance_mode));

    } catch {
      // Keep whatever name is already showing (default on first load)
      // rather than breaking pages that only need branding text.
    }

  }, []);

  useEffect(() => {

    refreshSettings();

  }, [refreshSettings]);

  useEffect(() => {

    document.title = `${libraryName} — Smart Library Platform`;

  }, [libraryName]);

  return (

    <SettingsContext.Provider
      value={{
        libraryName,
        maintenanceMode,
        refreshSettings,
      }}
    >

      {children}

    </SettingsContext.Provider>

  );

}
