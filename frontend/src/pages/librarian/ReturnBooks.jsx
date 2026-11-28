import { useState } from "react";

import DashboardLayout from "../../layouts/DashboardLayout";
import PageHeader from "../../components/ui/PageHeader";
import SearchBar from "../../components/ui/SearchBar";

import ReturnBooksTable from "../../components/librarian/ReturnBooksTable";

export default function ReturnBooks() {

    const [search, setSearch] = useState("");

    return (
        <DashboardLayout>

            <PageHeader
                title="Return Books"
                subtitle="Process physical returns and track active/e-book borrows. Physical books can only be returned here, at the library."
            />

            <div className="my-6">
                <SearchBar
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search member, membership ID, or book..."
                />
            </div>

            <ReturnBooksTable search={search} />

        </DashboardLayout>
    );
}
