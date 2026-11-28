import { useState } from "react";
import { User, Mail, Phone, Shield } from "lucide-react";

import DashboardLayout from "../../layouts/DashboardLayout";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";

import { useAuth } from "../../context/AuthContext";
import { updateProfile } from "../../services/profileService";

function Profile() {

    const { user } = useAuth();

    const [form, setForm] = useState({
        full_name: user?.full_name || "",
        phone: user?.phone || ""
    });

    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {

        setForm({
            ...form,
            [e.target.name]: e.target.value
        });

    };

    const handleSave = async () => {

        try {

            setLoading(true);

            await updateProfile(form);

            alert("Profile updated successfully.");

        }

        catch {

            alert("Unable to update profile.");

        }

        finally {

            setLoading(false);

        }

    };

    return (

        <DashboardLayout>

            <PageHeader
                title="My Profile"
                subtitle="Manage your account information."
            />

            <div className="max-w-4xl mx-auto">

                <Card padding="lg">

                    <div className="flex flex-col items-center">

                        <div
                            className="
                            w-28
                            h-28
                            rounded-full
                            bg-gradient-to-r
                            from-blue-600
                            to-indigo-700
                            flex
                            items-center
                            justify-center
                            text-white
                            text-5xl
                            font-bold"
                        >

                            {user?.full_name?.charAt(0)}

                        </div>

                        <h2 className="text-3xl font-bold mt-5">

                            {user?.full_name}

                        </h2>

                        <p className="text-slate-500">

                            {user?.email}

                        </p>

                    </div>

                    <div className="grid md:grid-cols-2 gap-6 mt-10">

                        <Input
                            label="Full Name"
                            name="full_name"
                            value={form.full_name}
                            onChange={handleChange}
                            icon={<User size={18}/>}
                        />

                        <Input
                            label="Email"
                            value={user?.email}
                            disabled
                            icon={<Mail size={18}/>}
                        />

                        <Input
                            label="Phone"
                            name="phone"
                            value={form.phone}
                            onChange={handleChange}
                            icon={<Phone size={18}/>}
                        />

                        <Input
                            label="Role"
                            value={user?.role}
                            disabled
                            icon={<Shield size={18}/>}
                        />

                    </div>

                    <div className="flex gap-4 mt-10">

                        <Button
                            onClick={handleSave}
                            disabled={loading}
                        >

                            {loading ? "Saving..." : "Save Changes"}

                        </Button>

                        <Button
                            variant="secondary"
                        >

                            Change Password

                        </Button>

                    </div>

                </Card>

            </div>

        </DashboardLayout>

    );

}

export default Profile;