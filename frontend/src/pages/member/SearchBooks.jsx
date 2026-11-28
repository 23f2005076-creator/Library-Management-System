import { useEffect, useState } from "react";

import DashboardLayout from "../../layouts/DashboardLayout";

import BookGrid from "../../components/books/BookGrid";
import BookSearchBar from "../../components/books/BookSearchBar";
import BookFilter from "../../components/books/BookFilter";
import EmptyBooks from "../../components/books/EmptyBooks";
import Pagination from "../../components/ui/Pagination";

import FullScreenLoader from "../../components/ui/FullScreenLoader";

import { getBooks } from "../../services/bookService";

const PAGE_SIZE = 12;

function SearchBooks() {

  const [books, setBooks] = useState([]);

  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");

  const [genre, setGenre] = useState("");

  const [language, setLanguage] = useState("");

  const [access, setAccess] = useState("");

  const [page, setPage] = useState(1);

  const [pages, setPages] = useState(0);

  const loadBooks = async () => {

    try {

      setLoading(true);

      const data = await getBooks({
        search,
        genre,
        language,
        page,
        page_size: PAGE_SIZE,
        public_only: access === "free",
        premium_only: access === "premium",
      });

      setBooks(data.items);

      setPages(data.pages);

    }

    catch (error) {

      console.error(error);

    }

    finally {

      setLoading(false);

    }

  };

  useEffect(() => {

    loadBooks();

  }, [search, genre, language, access, page]);

  useEffect(() => {

    setPage(1);

  }, [search, genre, language, access]);

  if (loading && books.length === 0) {

    return <FullScreenLoader />;

  }

  return (

    <DashboardLayout>

      <div className="space-y-6">

        <BookSearchBar

          value={search}

          onChange={setSearch}

        />

        <BookFilter

          genre={genre}

          language={language}

          access={access}

          onGenreChange={setGenre}

          onLanguageChange={setLanguage}

          onAccessChange={setAccess}

        />

        {

          books.length > 0

            ? (
                <>
                  <BookGrid

                    books={books}

                  />

                  <Pagination

                    page={page}

                    pages={pages}

                    onPageChange={setPage}

                  />
                </>
              )

            : (

                <EmptyBooks />

              )

        }

      </div>

    </DashboardLayout>

  );

}

export default SearchBooks;
