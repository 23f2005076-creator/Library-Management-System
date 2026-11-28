import { useEffect, useState } from "react";

import Card from "../ui/Card";
import Input from "../ui/Input";
import Button from "../ui/Button";

import { toast } from "react-toastify";

import {
    getSettings,
    updateSettings,
} from "../../services/settingsService";
import { useSettings } from "../../hooks/useSettings";

export default function SettingsForm() {

    const { refreshSettings } = useSettings();

    const [settings, setSettings] = useState({

        libraryName: "",

        maxBorrowDays: "",

        maxBooks: "",

        finePerDay: "",

        maxRenewals: "",

        maintenanceMode: false,

    });

    useEffect(() => {

        loadSettings();

    }, []);

    const loadSettings = async () => {

        try {

            const data = await getSettings();

            setSettings({

                libraryName: data.library_name,

                maxBorrowDays: data.max_borrow_days,

                maxBooks: data.max_books,

                finePerDay: data.fine_per_day,

                maxRenewals: data.max_renewals,

                maintenanceMode: data.maintenance_mode,

            });

        }

        catch {

            toast.error("Failed to load settings.");

        }

    };

    const handleChange = (e) => {

        setSettings({

            ...settings,

            [e.target.name]: e.target.value,

        });

    };

    const saveSettings = async () => {

        try {

            if (

                Number(settings.maxBorrowDays) <= 0 ||

                Number(settings.maxBooks) <= 0 ||

                Number(settings.finePerDay) < 0 ||

                Number(settings.maxRenewals) < 0

            ) {

                toast.error("Please enter valid settings.");

                return;

            }

            await updateSettings({

                library_name: settings.libraryName,

                max_borrow_days: Number(settings.maxBorrowDays),

                max_books: Number(settings.maxBooks),

                fine_per_day: Number(settings.finePerDay),

                max_renewals: Number(settings.maxRenewals),

                maintenance_mode: settings.maintenanceMode,

            });

            await loadSettings();
            await refreshSettings();

            toast.success("Settings saved successfully.");

        }

        catch {

            toast.error("Failed to save settings.");

        }

    };

    return (

        <Card hover={false} className="mt-8">

            <div className="grid md:grid-cols-2 gap-6">

                <Input
                    label="Library Name"
                    name="libraryName"
                    value={settings.libraryName}
                    onChange={handleChange}
                />

                <Input
                    label="Maximum Borrow Days"
                    type="number"
                    name="maxBorrowDays"
                    value={settings.maxBorrowDays}
                    onChange={handleChange}
                />

                <Input
                    label="Maximum Books"
                    type="number"
                    name="maxBooks"
                    value={settings.maxBooks}
                    onChange={handleChange}
                />

                <Input
                    label="Late Fine (₹/day)"
                    type="number"
                    name="finePerDay"
                    value={settings.finePerDay}
                    onChange={handleChange}
                />

                <Input
                    label="Maximum Renewals"
                    type="number"
                    name="maxRenewals"
                    value={settings.maxRenewals}
                    onChange={handleChange}
                />

            </div>

            <div className="mt-8 flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 px-6 py-5">

                <div>
                    <p className="font-semibold text-slate-900">
                        Maintenance Mode
                    </p>
                    <p className="text-sm text-slate-600 mt-1 max-w-xl">
                        When enabled, members and librarians see a maintenance banner and
                        cannot start new borrows or reservations. Returns, renewals and
                        Contact stay available, and admin access is never restricted.
                    </p>
                </div>

                <button
                    type="button"
                    role="switch"
                    aria-checked={settings.maintenanceMode}
                    aria-label="Toggle maintenance mode"
                    onClick={() =>
                        setSettings((prev) => ({
                            ...prev,
                            maintenanceMode: !prev.maintenanceMode,
                        }))
                    }
                    className={`shrink-0 relative w-16 h-9 rounded-full transition-colors duration-200 ${
                        settings.maintenanceMode ? "bg-amber-500" : "bg-slate-300"
                    }`}
                >
                    <span
                        className={`absolute top-1 left-1 w-7 h-7 rounded-full bg-white shadow transition-transform duration-200 ${
                            settings.maintenanceMode ? "translate-x-7" : ""
                        }`}
                    />
                </button>

            </div>

            <div className="flex justify-end mt-8">

                <Button onClick={saveSettings}>

                    Save Settings

                </Button>

            </div>

        </Card>

    );

}