import DashboardLayout from "../../layouts/DashboardLayout";

import PageHeader from "../../components/ui/PageHeader";

import BorrowTable from "../../components/librarian/BorrowTable";

export default function BorrowManagement(){

    return(

        <DashboardLayout>

            <PageHeader

                title="Borrow Management"

                subtitle="Track all borrowed books."

            />

            <BorrowTable/>

        </DashboardLayout>

    );

}