import { useState } from "react";

import DashboardLayout from "../../layouts/DashboardLayout";
import PageHeader from "../../components/ui/PageHeader";
import SearchBar from "../../components/ui/SearchBar";
import Button from "../../components/ui/Button";
import BookTable from "../../components/librarian/BookTable";
import AddBookModal from "../../components/librarian/AddBookModal";
import CatalogManagerModal from "../../components/librarian/CatalogManagerModal";

import { genreCatalog, languageCatalog } from "../../services/catalogService";

import { Plus, Tag, Globe2 } from "lucide-react";

export default function ManageBooks() {

    const [open, setOpen] = useState(false);
    const [catalogModal, setCatalogModal] = useState(null); // null | "genre" | "language"
    const [refresh, setRefresh] = useState(false);

    // ✅ Add these two lines
    const [search, setSearch] = useState("");

    const refreshBooks = () => {
        setRefresh(prev => !prev);
    };

    return (

        <DashboardLayout>

            <div className="sticky top-0 z-10 -mx-6 -mt-6 bg-slate-100 px-6 pt-6 pb-4 md:-mx-8 md:-mt-8 md:px-8 md:pt-8">

                <PageHeader
                    title="Manage Books"
                    subtitle="Add, update and remove books."
                />

                <div className="flex flex-wrap justify-between items-center gap-3 mt-6">

                    <SearchBar
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search books..."
                    />

                    <div className="flex flex-wrap items-center gap-3">

                        <Button variant="outline" onClick={() => setCatalogModal("genre")}>
                            <Tag size={16} />
                            Manage Genres
                        </Button>

                        <Button variant="outline" onClick={() => setCatalogModal("language")}>
                            <Globe2 size={16} />
                            Manage Languages
                        </Button>

                        <Button onClick={() => setOpen(true)}>
                            <Plus size={18} />
                            Add Book
                        </Button>

                    </div>

                </div>

            </div>

            {/* Pass search to BookTable */}
            <BookTable
                refresh={refresh}
                search={search}
            />

            {open && (
                <AddBookModal
                    onClose={() => setOpen(false)}
                    onSuccess={refreshBooks}
                />
            )}

            {catalogModal === "genre" && (
                <CatalogManagerModal
                    title="Manage Genres"
                    singularLabel="Genre"
                    resource={genreCatalog}
                    onClose={() => setCatalogModal(null)}
                    onChange={refreshBooks}
                />
            )}

            {catalogModal === "language" && (
                <CatalogManagerModal
                    title="Manage Languages"
                    singularLabel="Language"
                    resource={languageCatalog}
                    onClose={() => setCatalogModal(null)}
                    onChange={refreshBooks}
                />
            )}

        </DashboardLayout>

    );

}
