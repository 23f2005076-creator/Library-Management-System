import DashboardLayout from "../../layouts/DashboardLayout";

import PageHeader from "../../components/ui/PageHeader";

import SettingsForm from "../../components/admin/SettingsForm";

export default function Settings(){

    return(

        <DashboardLayout>

            <PageHeader

                title="Settings"

                subtitle="Library configuration."

            />

            <SettingsForm/>

        </DashboardLayout>

    );

}