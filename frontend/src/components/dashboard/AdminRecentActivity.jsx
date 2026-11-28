import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

import Card from "../ui/Card";

import { getAdminActivity } from "../../services/adminService";

const COLLAPSED_COUNT = 5;

function AdminRecentActivity() {

    const [activities, setActivities] = useState([]);
    const [expanded, setExpanded] = useState(false);

    useEffect(() => {

        async function loadActivities() {

            try {

                const data = await getAdminActivity();

                setActivities(data);

            }

            catch (err) {

                console.error(err);

            }

        }

        loadActivities();

    }, []);

    const visible = expanded ? activities : activities.slice(0, COLLAPSED_COUNT);
    const canExpand = activities.length > COLLAPSED_COUNT;

    return (

        <Card>

            <h2 className="text-2xl font-bold">

                Recent Activity

            </h2>

            <div
                className={`mt-6 space-y-4 ${expanded ? "max-h-96 overflow-y-auto pr-1" : ""}`}
            >

                {

                    activities.length === 0 ? (

                        <p className="text-gray-500">

                            No recent activity.

                        </p>

                    ) : (

                        visible.map((activity, index) => (

                            <div
                                key={`${activity.type}-${activity.date}-${index}`}
                                className="flex items-center gap-3"
                            >

                                <div className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />

                                <div>

                                    <p className="font-medium">

                                        {activity.message}

                                    </p>

                                    <p className="text-sm text-gray-500">

                                        {new Date(activity.date).toLocaleString()}

                                    </p>

                                </div>

                            </div>

                        ))

                    )

                }

            </div>

            {canExpand && (
                <button
                    onClick={() => setExpanded((prev) => !prev)}
                    className="mt-4 flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700 transition"
                >
                    {expanded ? (
                        <>
                            Show Less
                            <ChevronUp size={16} />
                        </>
                    ) : (
                        <>
                            Show More
                            <ChevronDown size={16} />
                        </>
                    )}
                </button>
            )}

        </Card>

    );

}

export default AdminRecentActivity;
