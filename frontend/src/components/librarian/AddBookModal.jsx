import { useForm } from "react-hook-form";
import { useState } from "react";

import Card from "../ui/Card";
import { toast } from "react-toastify";
import Input from "../ui/Input";
import Select from "../ui/Select";

import Button from "../ui/Button";
import PdfField from "./PdfField";

import { createBook, uploadBookCover, uploadBookPdf } from "../../services/bookService";
import { genreCatalog, languageCatalog } from "../../services/catalogService";
import { useCatalogOptions } from "../../hooks/useCatalogOptions";

export default function AddBookModal({
    onClose,
    onSuccess
}) {

    const {

        register,

        handleSubmit,

        formState: { isSubmitting },

    } = useForm();

    const [coverFile, setCoverFile] = useState(null);
    const [pdfFile, setPdfFile] = useState(null);

    const { options: genreOptions, loading: genresLoading } = useCatalogOptions(genreCatalog);
    const { options: languageOptions, loading: languagesLoading } = useCatalogOptions(languageCatalog);

    const submit = async (data) => {

        try {

            const payload = {
                ...data,
                genre_id: data.genre_id ? Number(data.genre_id) : null,
                language_id: data.language_id ? Number(data.language_id) : null,
            };

            const newBook = await createBook(payload);

            if (coverFile) {

                try {

                    await uploadBookCover(newBook.id, coverFile);

                }

                catch {

                    toast.error("Book added, but cover upload failed.");

                }

            }

            if (pdfFile) {

                try {

                    await uploadBookPdf(newBook.id, pdfFile);

                }

                catch (err) {

                    toast.error(
                        err.response?.data?.detail ||
                        "Book added, but PDF upload failed."
                    );

                }

            }

            toast.success("Book added successfully.");

            onSuccess();

            onClose();

        }

        catch {

            toast.error("Failed to add book.");

        }

    };

    return (

        <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50 p-4">

            <Card hover="false" className="w-[700px] max-h-[90vh] overflow-y-auto">

                <h2 className="text-2xl font-bold mb-6">

                    Add Book

                </h2>

                <form

                    onSubmit={handleSubmit(submit)}

                    className="grid grid-cols-2 gap-4"

                >

                    <Input

                        label="Title"

                        {...register("title")}

                    />

                    <Input

                        label="Author"

                        {...register("author")}

                    />

                    <Input

                        label="ISBN"

                        {...register("isbn")}

                    />

                    <Select

                        label="Genre"

                        options={genreOptions}

                        placeholder={genresLoading ? "Loading..." : "Select genre"}

                        {...register("genre_id")}

                    />

                    <Select

                        label="Language"

                        options={languageOptions}

                        placeholder={languagesLoading ? "Loading..." : "Select language"}

                        {...register("language_id")}

                    />

                    <Input
                        label="Description"
                        {...register("description")}
                    />

                    <Input

                        label="Publisher"

                        {...register("publisher")}

                    />

                    <Input

                        label="Cover Image URL"

                        {...register("cover_image")}

                    />

                    <div>

                        <label className="block mb-2 font-medium text-sm">

                            Or upload cover image

                        </label>

                        <input

                            type="file"

                            accept="image/*"

                            onChange={(e) => setCoverFile(e.target.files?.[0] || null)}

                            className="w-full text-sm"

                        />

                    </div>

                    <Input

                        type="number"

                        label="Published Year"

                        {...register("published_year", { valueAsNumber: true })}

                    />

                    <Input

                        type="number"

                        label="Total Copies"

                        {...register("total_copies", { valueAsNumber: true })}

                    />

                    <Input

                        type="number"

                        label="Available Copies"

                        {...register("available_copies", { valueAsNumber: true })}

                    />

                    <PdfField
                        file={pdfFile}
                        onFileChange={setPdfFile}
                    />

                    <label className="flex items-center gap-2 text-sm font-medium">

                        <input

                            type="checkbox"

                            {...register("is_premium")}

                        />

                        Premium Book (requires login/borrowing to access)

                    </label>

                    <div className="col-span-2 flex justify-end gap-3 mt-4">

                        <Button

                            type="button"

                            variant="secondary"

                            onClick={onClose}
                            disabled={isSubmitting}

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