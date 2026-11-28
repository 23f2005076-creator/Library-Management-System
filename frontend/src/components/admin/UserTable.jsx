import { useEffect, useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import DataTable from "../common/DataTable";
import Avatar from "../ui/Avatar";
import IconButton from "../ui/IconButton";

import {

    Pencil,

    Trash2,

    UserX,

    UserCheck,

    Users as UsersIcon

} from "lucide-react";

import {

    getUsers,

    deleteUser,

    deactivateUser,

    reactivateUser

} from "../../services/userService";

import EditUserModal from "./EditUserModal";

import { toast } from "react-toastify";

const ROLE_STYLES = {

    admin: "bg-purple-50 text-purple-700 ring-1 ring-inset ring-purple-200",

    librarian: "bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200",

    member: "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200",

};

function RoleBadge({ role }) {

    return (
        <span
            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                ROLE_STYLES[role] || ROLE_STYLES.member
            }`}
        >
            {role}
        </span>
    );

}

export default function UserTable(){

    const { user: currentUser } = useAuth();

    const [

        users,

        setUsers

    ] = useState([]);

    const [loading, setLoading] = useState(true);

    const [

        selectedUser,

        setSelectedUser

    ] = useState(null);

    const loadUsers = async ()=>{

        try{

            const data = await getUsers();

            setUsers(data);

        }

        catch(err){

            console.error(err);

        }

        finally {

            setLoading(false);

        }

    };

    useEffect(()=>{

        loadUsers();

    },[]);

    const removeUser = async (id) => {

        if (!window.confirm("Permanently delete this user? This is only possible if they have no borrow or reservation history."))
            return;

        try {

            await deleteUser(id);

            toast.success("User deleted successfully.");

            loadUsers();

        }

        catch (error) {

            toast.error(

                error.response?.data?.detail ||

                "Unable to delete user."

            );

        }

    };

    const toggleActive = async (user) => {

        const action = user.is_active ? "deactivate" : "reactivate";

        if (user.is_active && !window.confirm(
            "Deactivate this user? They will no longer be able to log in, but their borrow/reservation history is preserved."
        )) {
            return;
        }

        try {

            if (user.is_active) {
                await deactivateUser(user.id);
            } else {
                await reactivateUser(user.id);
            }

            toast.success(`User ${action}d successfully.`);

            loadUsers();

        }

        catch (error) {

            toast.error(
                error.response?.data?.detail ||
                `Unable to ${action} user.`
            );

        }

    };

    const columns = [

        {
            key: "full_name",
            title: "Name",
            render: (user) => (
                <div className="flex items-center gap-3">
                    <Avatar name={user.full_name} />
                    <span className="font-medium text-slate-800">{user.full_name}</span>
                </div>
            ),
        },

        {
            key: "email",
            title: "Email",
        },

        {
            key: "phone",
            title: "Phone",
        },

        {
            key: "role",
            title: "Role",
            render: (user) => <RoleBadge role={user.role} />,
        },

        {
            key: "is_active",
            title: "Status",
            render: (user) => (
                <span
                    className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
                        user.is_active
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
                            : "bg-slate-100 text-slate-500 ring-1 ring-inset ring-slate-200"
                    }`}
                >
                    {user.is_active ? "Active" : "Deactivated"}
                </span>
            ),
        },

    ];

    return(

        <>

        <DataTable

            columns={columns}

            data={users}

            loading={loading}

            emptyIcon={UsersIcon}

            emptyMessage="No users found."

            renderActions={(user) => (

                <>

                    {user.role !== "admin" && (
                        <IconButton
                            title="Edit user"
                            onClick={() => setSelectedUser(user)}
                        >
                            <Pencil size={16}/>
                        </IconButton>
                    )}

                    {currentUser.id !== user.id && user.role !== "admin" && (
                        <IconButton
                            title={user.is_active ? "Deactivate user" : "Reactivate user"}
                            onClick={() => toggleActive(user)}
                        >
                            {user.is_active ? <UserX size={16} /> : <UserCheck size={16} />}
                        </IconButton>
                    )}

                    {currentUser.id !== user.id && user.role !== "admin" && (
                        <IconButton
                            variant="danger"
                            title="Delete user"
                            onClick={() => removeUser(user.id)}
                        >
                            <Trash2 size={16} />
                        </IconButton>
                    )}

                </>

            )}

        />

        {

            selectedUser &&

            <EditUserModal

                user={selectedUser}

                onClose={()=>setSelectedUser(null)}

                onSuccess={()=>{

                    loadUsers();

                    setSelectedUser(null);

                }}

            />

        }

        </>

    );

}
