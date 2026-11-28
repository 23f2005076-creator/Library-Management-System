import DashboardLayout from "../../layouts/DashboardLayout";

import PageHeader from "../../components/ui/PageHeader";

import ReportsCard from "../../components/admin/ReportsCard";

export default function Reports(){

    return(

        <DashboardLayout>

            <PageHeader

                title="Reports"

                subtitle="Library analytics."

            />

            <ReportsCard/>

        </DashboardLayout>

    );

}