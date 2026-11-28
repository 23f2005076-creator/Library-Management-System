import { useState, useMemo } from "react";
import { Lock, ArrowLeft } from "lucide-react";
import { toast } from "react-toastify";

import DashboardLayout from "../../layouts/DashboardLayout";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import { useNavigate } from "react-router-dom";
import { changePassword } from "../../services/userService";

export default function ChangePassword() {

    const [form, setForm] = useState({
        current_password: "",
        new_password: "",
        confirm_password: "",
    });

    const navigate = useNavigate();

    const handleChange = (e) => {

        setForm({
            ...form,
            [e.target.name]: e.target.value,
        });

    };

    const handleSubmit = async () => {

        if (form.new_password !== form.confirm_password) {

            toast.error("Passwords do not match.");

            return;

        }

        try {

            const res = await changePassword({
                current_password: form.current_password,
                new_password: form.new_password,
            });

            toast.success(res.message);

            setForm({
                current_password: "",
                new_password: "",
                confirm_password: "",
            });

        }

        catch (err) {

            toast.error(
                err.response?.data?.detail ||
                "Unable to change password."
            );

        }

    };

    const passwordStrength = useMemo(() => {

        const password = form.new_password;

        let score = 0;

        if (password.length >= 8)
            score++;

        if (/[A-Z]/.test(password))
            score++;

        if (/[a-z]/.test(password))
            score++;

        if (/[0-9]/.test(password))
            score++;

        if (/[^A-Za-z0-9]/.test(password))
            score++;

        return score;

    }, [form.new_password]);

    const strengthText = [

        "Very Weak",

        "Weak",

        "Medium",

        "Good",

        "Strong",

        "Excellent"

    ][passwordStrength];

    const strengthColor = [

        "bg-red-500",

        "bg-orange-500",

        "bg-yellow-500",

        "bg-blue-500",

        "bg-green-500",

        "bg-green-600"

    ][passwordStrength];

    return (

        <DashboardLayout>

            <PageHeader
                title="Change Password"
                subtitle="Keep your account secure."
            />
            <div className="mb-6">

                <Button
                    variant="secondary"
                    onClick={() => navigate(-1)}
                >

                    <ArrowLeft size={18} />

                    Back

                </Button>

            </div>

            <div className="max-w-3xl mx-auto">

                <Card padding="lg">

                    <div className="space-y-6">

                        <div className="relative">

                            <Input
                                label="Current Password"
                                name="current_password"
                                type="password"
                                value={form.current_password}
                                onChange={handleChange}
                                icon={<Lock size={18} />}
                            />

                        </div>

                        <div className="relative">

                            <Input
                                label="New Password"
                                name="new_password"
                                type="password"
                                value={form.new_password}
                                onChange={handleChange}
                                icon={<Lock size={18} />}
                            />

                        </div>

                        <div className="relative">

                            <Input
                                label="Confirm Password"
                                name="confirm_password"
                                type="password"
                                value={form.confirm_password}
                                onChange={handleChange}
                                icon={<Lock size={18} />}
                            />
                            <div className="mt-2">

                                <div className="flex justify-between text-sm">

                                    <span>Password Strength</span>

                                    <span className="font-semibold">

                                        {strengthText}

                                    </span>

                                </div>

                                <div className="w-full h-2 bg-slate-200 rounded mt-2">

                                    <div

                                        className={`h-2 rounded transition-all duration-300 ${strengthColor}`}

                                        style={{
                                            width: `${passwordStrength * 20}%`
                                        }}

                                    />

                                </div>

                            </div>
                            <div className="mt-5 text-sm space-y-2">

                                <p className="font-semibold">

                                    Password must contain:

                                </p>

                                <p className={form.new_password.length >= 8 ? "text-green-600" : "text-gray-500"}>

                                    ✓ Minimum 8 characters

                                </p>

                                <p className={/[A-Z]/.test(form.new_password) ? "text-green-600" : "text-gray-500"}>

                                    ✓ One uppercase letter

                                </p>

                                <p className={/[a-z]/.test(form.new_password) ? "text-green-600" : "text-gray-500"}>

                                    ✓ One lowercase letter

                                </p>

                                <p className={/[0-9]/.test(form.new_password) ? "text-green-600" : "text-gray-500"}>

                                    ✓ One number

                                </p>

                                <p className={/[^A-Za-z0-9]/.test(form.new_password) ? "text-green-600" : "text-gray-500"}>

                                    ✓ One special character

                                </p>

                            </div>

                        </div>

                        <div className="flex gap-4 mt-8">

                            <Button
                                onClick={handleSubmit}
                            >

                                Save Password

                            </Button>

                            <Button

                                variant="secondary"

                                onClick={() => navigate(-1)}

                            >

                                Cancel

                            </Button>

                        </div>

                    </div>

                </Card>

            </div>

        </DashboardLayout>

    );

}