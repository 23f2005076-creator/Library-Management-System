import { useForm } from "react-hook-form";
import { useState } from "react";
import { createPortal } from "react-dom";
import Card from "../ui/Card";
import Input from "../ui/Input";
import Select from "../ui/Select";
import Button from "../ui/Button";
import PdfField from "./PdfField";
import { toast } from "react-toastify";
import { updateBook, uploadBookCover, uploadBookPdf, removeBookPdf } from "../../services/bookService";
import { genreCatalog, languageCatalog } from "../../services/catalogService";
import { useCatalogOptions } from "../../hooks/useCatalogOptions";

// If the book's current genre/language has since been deactivated, it
// still needs to appear in the dropdown (clearly marked) so saving the
// form without touching that field doesn't silently break it - deleting
// it from the list entirely would make react-hook-form fall back to an
// empty selection instead.
function withCurrentValue(activeOptions, current) {
  if (!current || activeOptions.some((o) => o.value === current.id)) {
    return activeOptions;
  }

  return [
    { value: current.id, label: `${current.name} — Inactive` },
    ...activeOptions,
  ];
}

export default function EditBookModal({

    book,

    onClose,

    onSuccess

}) {



  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    defaultValues: {
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      genre_id: book.genre?.id ?? "",
      language_id: book.language?.id ?? "",
      description: book.description,
      publisher: book.publisher,
      published_year: book.published_year,
      total_copies: book.total_copies,
      available_copies: book.available_copies,
      cover_image: book.cover_image,
      is_premium: book.is_premium,
    },
  });

  const [coverFile, setCoverFile] = useState(null);
  const [pdfFile, setPdfFile] = useState(null);
  const [removePdf, setRemovePdf] = useState(false);

  const { options: activeGenreOptions, loading: genresLoading } = useCatalogOptions(genreCatalog);
  const { options: activeLanguageOptions, loading: languagesLoading } = useCatalogOptions(languageCatalog);

  const genreOptions = withCurrentValue(activeGenreOptions, book.genre);
  const languageOptions = withCurrentValue(activeLanguageOptions, book.language);

  const borrowedCount = book.total_copies - book.available_copies;

  const onSubmit = async (data) => {

        if (data.total_copies < borrowedCount) {
            toast.error(
                `${borrowedCount} cop${borrowedCount === 1 ? "y is" : "ies are"} currently borrowed. ` +
                `Total copies cannot be reduced below ${borrowedCount}.`
            );
            return;
        }

        if (pdfFile) {
            const confirmed = window.confirm(
                "This will replace the current e-book. If the new file's content is " +
                "different, members currently reading this book will have their " +
                "reading progress reset and be notified. Continue?"
            );

            if (!confirmed) return;
        }

        try {

            const payload = {
                ...data,
                genre_id: data.genre_id ? Number(data.genre_id) : null,
                language_id: data.language_id ? Number(data.language_id) : null,
            };

            await updateBook(book.id, payload);

            if (coverFile) {

                try {

                    await uploadBookCover(book.id, coverFile);

                }

                catch {

                    toast.error("Book updated, but cover upload failed.");

                }

            }

            // The PDF is only ever touched when the librarian explicitly
            // picked a replacement or clicked Remove - editing any other
            // field leaves it exactly as it was.
            if (pdfFile) {

                try {

                    await uploadBookPdf(book.id, pdfFile);

                }

                catch (err) {

                    toast.error(
                        err.response?.data?.detail ||
                        "Book updated, but PDF upload failed."
                    );

                }

            }

            else if (removePdf) {

                try {

                    await removeBookPdf(book.id);

                }

                catch {

                    toast.error("Book updated, but removing the PDF failed.");

                }

            }

            toast.success("Book updated successfully.");

            onSuccess();

        }

        catch (error) {

            toast.error(
                error.response?.data?.detail ||
                "Failed to update book."
            );

        }

    };

  return createPortal(

    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">

      <Card hover={false} className="w-[750px] max-h-[90vh] overflow-y-auto">

        <h2 className="text-2xl font-bold mb-6">

          Edit Book

        </h2>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="grid grid-cols-2 gap-5"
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

              Or upload new cover image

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
            currentFilename={removePdf ? null : book.pdf_filename}
            currentSize={book.pdf_size}
            file={pdfFile}
            onFileChange={setPdfFile}
            markedForRemoval={removePdf}
            onToggleRemove={setRemovePdf}
          />

          <label className="col-span-2 flex items-center gap-2 text-sm font-medium">

            <input

              type="checkbox"

              {...register("is_premium")}

            />

            Premium Book (requires login/borrowing to access)

          </label>

          <div className="col-span-2 flex justify-end gap-4 mt-6">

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

              Update Book

            </Button>

          </div>

        </form>

      </Card>

    </div>,
    document.body

  );

}