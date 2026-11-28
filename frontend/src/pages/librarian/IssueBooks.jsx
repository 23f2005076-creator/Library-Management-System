import { useState } from "react";

import DashboardLayout from "../../layouts/DashboardLayout";
import PageHeader from "../../components/ui/PageHeader";
import SearchBar from "../../components/ui/SearchBar";

import IssueBookForm from "../../components/librarian/IssueBookForm";
import BorrowRequestsTable from "../../components/librarian/BorrowRequestsTable";

export default function IssueBooks() {

    const [search, setSearch] = useState("");
    const [refresh, setRefresh] = useState(false);

    return (
        <DashboardLayout>

            <PageHeader
                title="Issue Books"
                subtitle="Issue a book directly, or review and approve members' online borrow requests."
            />

            <IssueBookForm onIssued={() => setRefresh((r) => !r)} />

            <div className="mt-10">

                <h3 className="text-lg font-bold text-slate-900 mb-4">
                    Pending Borrow Requests
                </h3>

                <div className="mb-6">
                    <SearchBar
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search member or book..."
                    />
                </div>

                <BorrowRequestsTable search={search} refresh={refresh} />

            </div>

        </DashboardLayout>
    );
}
