import DashboardLayout from "../../layouts/DashboardLayout";

import PageHeader from "../../components/ui/PageHeader";

import UserTable from "../../components/admin/UserTable";

export default function Users(){

    return(

        <DashboardLayout>

            <PageHeader

                title="Users"

                subtitle="Manage members and librarians."

            />

            <UserTable/>

        </DashboardLayout>

    );

}