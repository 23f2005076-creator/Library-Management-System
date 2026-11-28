import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";

import Card from "../ui/Card";
import Button from "../ui/Button";

import {
    getBorrowRecords,
    returnIssuedBook,
} from "../../services/librarianBorrowService";

import { toast } from "react-toastify";

export default function BorrowTable({ search, refresh }) {

    const [records, setRecords] = useState([]);

    const [loading, setLoading] = useState(true);

    const loadRecords = async () => {

        try {

            const data = await getBorrowRecords(search);

            setRecords(data);

        }

        catch (err) {

            console.error(err);

            toast.error("Unable to load borrow records.");

        }

        finally {

            setLoading(false);

        }

    };

    useEffect(() => {

        loadRecords();

    }, [search, refresh]);

    const handleReturn = async (borrowId) => {

        try {

            await returnIssuedBook(borrowId);

            toast.success("Book returned successfully.");

            loadRecords();

        }

        catch {

            toast.error("Unable to return book.");

        }

    };

    if (loading) {

        return (

            <Card>

                <div className="py-12 text-center">

                    Loading...

                </div>

            </Card>

        );

    }

    return (

        <Card>

            <table className="w-full">

                <thead>

                    <tr className="border-b">

                        <th className="p-4 text-left">Member</th>

                        <th className="p-4 text-left">Book</th>

                        <th className="p-4 text-left">Borrow Date</th>

                        <th className="p-4 text-left">Due Date</th>

                        <th className="p-4 text-left">Status</th>

                        <th className="p-4 text-center">Action</th>

                    </tr>

                </thead>

                <tbody>

                    {records.length === 0 ? (

                        <tr>

                            <td
                                colSpan={6}
                                className="text-center py-12 text-slate-500"
                            >

                                No Borrow Records

                            </td>

                        </tr>

                    ) : (

                        records.map((record) => (

                            <tr
                                key={record.id}
                                className="border-b hover:bg-slate-50"
                            >

                                <td className="p-4">

                                    {record.user.full_name}

                                </td>

                                <td className="p-4">

                                    {record.book.title}

                                </td>

                                <td className="p-4">

                                    {record.borrow_date}

                                </td>

                                <td className="p-4">

                                    {record.due_date}

                                </td>

                                <td className="p-4">

                                    {record.status}

                                </td>

                                <td className="p-4">

                                    {record.status === "borrowed" && (

                                        <Button
                                            size="sm"
                                            onClick={() =>
                                                handleReturn(record.id)
                                            }
                                        >

                                            <RotateCcw size={16} />

                                            Return

                                        </Button>

                                    )}

                                </td>

                            </tr>

                        ))

                    )}

                </tbody>

            </table>

        </Card>

    );

}