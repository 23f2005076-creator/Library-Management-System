import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { User, Mail, Phone, Shield } from "lucide-react";

import DashboardLayout from "../../layouts/DashboardLayout";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth";
import { updateProfile } from "../../services/profileService";

function Profile() {
    const navigate = useNavigate();

    const { user, updateUser } = useAuth();

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm({
        defaultValues: {
            full_name: user?.full_name || "",
            phone: user?.phone || "",
        },
    });

    const onSubmit = async (data) => {

        try {

            const updated = await updateProfile({
                full_name: data.full_name,
                phone: data.phone,
            });

            updateUser(updated);

            toast.success("Profile updated successfully.");

        }

        catch (error) {

            toast.error(
                error.response?.data?.detail ||
                error.message ||
                "Unable to update profile."
            );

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

                    <form onSubmit={handleSubmit(onSubmit)}>

                        <div className="grid md:grid-cols-2 gap-6 mt-10">

                            <Input
                                label="Full Name"
                                icon={<User size={18}/>}
                                error={errors.full_name?.message}
                                {...register("full_name", {
                                    required: "Full name is required",
                                })}
                            />

                            <Input
                                label="Email"
                                value={user?.email}
                                disabled
                                icon={<Mail size={18}/>}
                            />

                            <Input
                                label="Phone"
                                icon={<Phone size={18}/>}
                                error={errors.phone?.message}
                                {...register("phone", {
                                    required: "Phone number is required",
                                    pattern: {
                                        value: /^[0-9]{10}$/,
                                        message: "Enter a valid 10-digit phone number",
                                    },
                                })}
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
                                type="submit"
                                loading={isSubmitting}
                            >

                                Save Changes

                            </Button>

                            <Button
                                type="button"
                                variant="secondary"
                                onClick={() => navigate("/change-password")}
                            >

                                Change Password

                            </Button>

                        </div>

                    </form>

                </Card>

            </div>

        </DashboardLayout>

    );

}

export default Profile;