import { useForm } from "react-hook-form";

import Card from "../ui/Card";
import Button from "../ui/Button";

import { updateUserRole } from "../../services/userService";

import { toast } from "react-toastify";

export default function EditUserModal({

    user,

    onClose,

    onSuccess

}) {

    const {

        register,

        handleSubmit,

        formState: { isSubmitting }

    } = useForm({

        defaultValues: {

            role: user.role

        }

    });

    const submit = async (data) => {

        try {

            await updateUserRole(

                user.id,

                data.role

            );

            toast.success("Role updated successfully.");

            onSuccess();

            onClose();

        }

        catch {

            toast.error("Unable to update role.");

        }

    };

    return (

        <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50">

            <Card
                hover={false}
                className="w-[450px]"
            >

                <h2 className="text-2xl font-bold mb-6">

                    Edit User Role

                </h2>

                <form
                    onSubmit={handleSubmit(submit)}
                >

                    <select
                        {...register("role")}
                        className="w-full border rounded-xl p-3"
                    >

                        <option value="member">

                            Member

                        </option>

                        <option value="librarian">

                            Librarian

                        </option>

                        {/* <option value="admin">

                            Admin

                        </option> */}

                    </select>

                    <div className="flex justify-end gap-3 mt-6">

                        <Button
                            type="button"
                            variant="secondary"
                            onClick={onClose}
                        >

                            Cancel

                        </Button>

                        <Button
                            type="submit"
                            loading={isSubmitting}
                        >

                            Save

                        </Button>

                    </div>

                </form>

            </Card>

        </div>

    );

}