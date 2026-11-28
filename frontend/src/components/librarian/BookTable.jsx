import { useEffect, useState } from "react";
import { Pencil, Trash2, BookOpen, Archive, ArchiveRestore, Send } from "lucide-react";

import DataTable from "../common/DataTable";
import IconButton from "../ui/IconButton";
import Pagination from "../ui/Pagination";
import Badge from "../ui/Badge";

import { getBooks, deleteBook, archiveBook, unarchiveBook } from "../../services/bookService";
import EditBookModal from "./EditBookModal";
import IssueBookModal from "./IssueBookModal";
import { toast } from "react-toastify";

const PAGE_SIZE = 10;

export default function BookTable({
    refresh,
    search
}) {

    const [books, setBooks] = useState([]);

    const [loading, setLoading] = useState(true);

    const [selectedBook, setSelectedBook] = useState(null);

    const [issuingBook, setIssuingBook] = useState(null);

    const [page, setPage] = useState(1);

    const [pages, setPages] = useState(0);

    const loadBooks = async () => {

        try {

            const data = await getBooks({

                search,

                page,

                page_size: PAGE_SIZE,

                include_inactive: true,

            });

            setBooks(data.items);

            setPages(data.pages);

        }

        catch (err) {

            console.error(err);

            toast.error("Unable to load books.");

        }

        finally {

            setLoading(false);

        }

    };

    useEffect(() => {

        loadBooks();

    }, [refresh, search, page]);

    useEffect(() => {

        setPage(1);

    }, [refresh, search]);

    const handleDelete = async (id) => {

        if (!window.confirm("Delete this book? This is only possible if it has no borrow or reservation history.")) return;

        try {

            await deleteBook(id);

            toast.success("Book deleted.");

            loadBooks();

        }

        catch (error) {

            toast.error(
                error.response?.data?.detail ||
                "Unable to delete."
            );

        }

    };

    const handleArchive = async (book) => {

        const borrowedCount = book.total_copies - book.available_copies;

        const message = borrowedCount > 0
            ? `This book is currently borrowed by ${borrowedCount} cop${borrowedCount === 1 ? "y" : "ies"}. It will be removed from the active catalogue, but existing borrow records will be preserved and borrowers will be notified. Continue?`
            : "This will remove the book from the active catalogue. Continue?";

        if (!window.confirm(message)) return;

        try {

            await archiveBook(book.id);

            toast.success("Book archived.");

            loadBooks();

        }

        catch (error) {

            toast.error(
                error.response?.data?.detail ||
                "Unable to archive book."
            );

        }

    };

    const handleUnarchive = async (book) => {

        try {

            await unarchiveBook(book.id);

            toast.success("Book restored to the active catalogue.");

            loadBooks();

        }

        catch {

            toast.error("Unable to restore book.");

        }

    };

    const columns = [

        {
            key: "title",
            title: "Title",
            className: "font-medium text-slate-800",
        },

        {
            key: "author",
            title: "Author",
        },

        {
            key: "genre",
            title: "Genre",
            render: (row) => row.genre?.name || "—",
        },

        {
            key: "available_copies",
            title: "Available",
        },

        {
            key: "has_pdf",
            title: "PDF",
            render: (row) => (
                <Badge color={row.has_pdf ? "green" : "gray"}>
                    {row.has_pdf ? "Available" : "Not Available"}
                </Badge>
            ),
        },

        {
            key: "is_premium",
            title: "Access",
            render: (row) => (
                <Badge color={row.is_premium ? "yellow" : "green"}>
                    {row.is_premium ? "Premium" : "Free"}
                </Badge>
            ),
        },

        {
            key: "is_active",
            title: "Status",
            render: (row) => (
                <Badge color={row.is_active ? "green" : "gray"}>
                    {row.is_active ? "Active" : "Archived"}
                </Badge>
            ),
        },

    ];

    return (

        <>

            <DataTable

                columns={columns}

                data={books}

                loading={loading}

                emptyIcon={BookOpen}

                emptyMessage="No books found."

                renderActions={(book) => (

                    <>

                        <IconButton
                            title="Edit book"
                            onClick={() => setSelectedBook(book)}
                        >
                            <Pencil size={16} />
                        </IconButton>

                        {book.is_active && (
                            <IconButton
                                title="Issue book"
                                onClick={() => setIssuingBook(book)}
                            >
                                <Send size={16} />
                            </IconButton>
                        )}

                        {book.is_active ? (
                            <IconButton
                                title="Archive book"
                                onClick={() => handleArchive(book)}
                            >
                                <Archive size={16} />
                            </IconButton>
                        ) : (
                            <IconButton
                                title="Restore book"
                                onClick={() => handleUnarchive(book)}
                            >
                                <ArchiveRestore size={16} />
                            </IconButton>
                        )}

                        <IconButton
                            variant="danger"
                            title="Delete book"
                            onClick={() => handleDelete(book.id)}
                        >
                            <Trash2 size={16} />
                        </IconButton>

                    </>

                )}

            />

            <Pagination

                page={page}

                pages={pages}

                onPageChange={setPage}

            />

            {

                selectedBook &&

                <EditBookModal
                    book={selectedBook}
                    onClose={() => setSelectedBook(null)}
                    onSuccess={()=>{
                        loadBooks();
                        setSelectedBook(null);
                    }}
                />

            }

            {

                issuingBook &&

                <IssueBookModal
                    book={issuingBook}
                    onClose={() => setIssuingBook(null)}
                    onSuccess={loadBooks}
                />

            }

        </>

    );

}
