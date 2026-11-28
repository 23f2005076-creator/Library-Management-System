import { useState } from "react";
import { AlertTriangle } from "lucide-react";

import { useSettings } from "../../hooks/useSettings";
import { useAuth } from "../../hooks/useAuth";

// Shown on every page (mounted once in App.jsx) whenever
// Settings.maintenance_mode is on - purely informational here, the
// actual restriction (new borrows/reservations rejected) is enforced
// server-side (see backend/app/dependencies/maintenance.py), not by
// this component.
export default function MaintenanceBanner() {
  const { maintenanceMode } = useSettings();
  const { user } = useAuth();
  const [dismissed, setDismissed] = useState(false);

  if (!maintenanceMode || dismissed) return null;

  const role = user?.role?.toUpperCase();
  const isAdmin = role === "ADMIN";

  return (
    <div className="bg-amber-500 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3 flex items-start sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <AlertTriangle size={20} className="shrink-0 mt-0.5 sm:mt-0" />

          <p className="text-sm font-medium leading-snug">
            {isAdmin ? (
              <>
                <span className="font-bold">Maintenance Mode ACTIVE.</span>{" "}
                Members and librarians cannot start new borrows or reservations.
                Turn it off in Settings when maintenance is complete.
              </>
            ) : (
              <>
                <span className="font-bold">Maintenance Mode.</span>{" "}
                The library is currently undergoing maintenance. Borrowing and
                reservations are temporarily paused - some features may be
                unavailable.
              </>
            )}
          </p>
        </div>

        <button
          onClick={() => setDismissed(true)}
          className="shrink-0 text-xs font-semibold underline underline-offset-2 hover:no-underline"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
