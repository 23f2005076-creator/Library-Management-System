import BookCard from "../books/BookCard";
import { useEffect, useState } from "react";
import { getBooks } from "../../services/bookService";
import { useSearchParams } from "react-router-dom";
import { Unlock, Crown } from "lucide-react";


function FeaturedBooks() {

    const [freeBooks, setFreeBooks] = useState([]);

    const [premiumBooks, setPremiumBooks] = useState([]);

    const [loading, setLoading] = useState(true);

    const [searchParams] = useSearchParams();

    const search = searchParams.get("search") || "";

    const genre = searchParams.get("genre") || "";

    useEffect(() => {

        loadBooks();

    }, [search, genre]);

    const loadBooks = async () => {

        try {

            const [freeData, premiumData] = await Promise.all([

                getBooks({
                    title: search,
                    genre: genre,
                    public_only: true,
                    page_size: 8,
                }),

                getBooks({
                    title: search,
                    genre: genre,
                    premium_only: true,
                    page_size: 8,
                }),

            ]);

            setFreeBooks(freeData.items);

            setPremiumBooks(premiumData.items);

        }

        catch (error) {

            console.error(error);

        }

        finally {

            setLoading(false);

        }

    };

    if (loading) {

        return (

            <div className="py-20 text-center">

                Loading Books...

            </div>

        );

    }

    if (freeBooks.length === 0 && premiumBooks.length === 0) {

        return (

            <div className="py-20 text-center text-slate-500">

                No books found.

            </div>

        );

    }

    return (

        <section className="bg-slate-50 py-24">

            <div className="max-w-7xl mx-auto px-6 space-y-20">

                {freeBooks.length > 0 && (

                    <div>

                        <div className="text-center mb-16">

                            <span className="inline-flex items-center gap-2 uppercase tracking-widest text-emerald-600 font-semibold">
                                <Unlock size={16} />
                                Free Books
                            </span>

                            <h2 className="text-5xl font-bold mt-4 text-slate-900">

                                Read Without Limits

                            </h2>

                            <p className="mt-4 text-slate-500">

                                Freely browsable and readable by everyone.

                            </p>

                        </div>

                        <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-8">

                            {freeBooks.map(book => (

                                <BookCard

                                    key={book.id}

                                    book={book}

                                    detailsTo={`/books/${book.id}`}

                                />

                            ))}

                        </div>

                    </div>

                )}

                {premiumBooks.length > 0 && (

                    <div>

                        <div className="text-center mb-16">

                            <span className="inline-flex items-center gap-2 uppercase tracking-widest text-amber-600 font-semibold">
                                <Crown size={16} />
                                Premium Books
                            </span>

                            <h2 className="text-5xl font-bold mt-4 text-slate-900">

                                Our Curated Collection

                            </h2>

                            <p className="mt-4 text-slate-500">

                                Borrow these titles with your library membership.

                            </p>

                        </div>

                        <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-8">

                            {premiumBooks.map(book => (

                                <BookCard

                                    key={book.id}

                                    book={book}

                                />

                            ))}

                        </div>

                    </div>

                )}

            </div>

        </section>

    );

}

export default FeaturedBooks;
