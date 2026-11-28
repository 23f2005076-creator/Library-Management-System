import api from "../api/axios";

/*
====================
GET ALL USERS
====================
*/

export const getUsers = async () => {

    const response = await api.get("/users/");

    return response.data;

};

/*
====================
UPDATE USER ROLE
====================
*/

export const updateUserRole = async (

    id,

    role

) => {

    const response = await api.put(

        `/users/${id}`,

        {

            role

        }

    );

    return response.data;

};

/*
====================
DELETE USER
====================
*/

export const deleteUser = async (

    id

) => {

    const response = await api.delete(

        `/users/${id}`

    );

    return response.data;

};

export const deactivateUser = async (id) => {

    const response = await api.put(`/users/${id}/deactivate`);

    return response.data;

};

export const reactivateUser = async (id) => {

    const response = await api.put(`/users/${id}/reactivate`);

    return response.data;

};

export async function changePassword(data) {

    const response = await api.put(
        "/users/change-password",
        data
    );

    return response.data;

}





