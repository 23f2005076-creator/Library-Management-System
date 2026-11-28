import Sidebar from "../components/dashboard/Sidebar";
import Topbar from "../components/dashboard/Topbar";

import { DashboardProvider } from "../context/DashboardContext";

function DashboardLayout({ children }) {

  return (

    <DashboardProvider>

      <div className="flex h-screen overflow-hidden bg-slate-100">

        <Sidebar />

        <div className="flex flex-col flex-1 min-w-0">

          <Topbar />

          <main className="flex-1 overflow-auto">

            <div className="max-w-7xl mx-auto p-6 md:p-8 space-y-8">

              {children}

            </div>

          </main>

        </div>

      </div>

    </DashboardProvider>

  );

}

export default DashboardLayout;