import { useState } from "react";

import DashboardLayout from "../../layouts/DashboardLayout";
import PageHeader from "../../components/ui/PageHeader";
import SearchBar from "../../components/ui/SearchBar";

import ReservationTable from "../../components/librarian/ReservationTable";

export default function ReservationManagement() {

    const [search, setSearch] = useState("");
    const [refresh] = useState(false);

    return (
        <DashboardLayout>

            <PageHeader
                title="Reservation Management"
                subtitle="Reservations are fulfilled automatically by priority when a copy becomes available. Cancel one if needed."
            />

            <div className="my-6">
                <SearchBar
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search member or book..."
                />
            </div>

            <ReservationTable
                search={search}
                refresh={refresh}
            />

        </DashboardLayout>
    );
}