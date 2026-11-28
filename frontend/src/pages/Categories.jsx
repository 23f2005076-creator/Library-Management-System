import { useEffect, useState } from "react";

import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import CategoryCard from "../components/books/CategoryCard";
import { getCategories } from "../services/bookService";


export default function Categories() {

    const [categories, setCategories] = useState([]);

    const [loading, setLoading] = useState(true);

    const loadCategories = async () => {

        try {

            const data = await getCategories();

            setCategories(data);

        }

        catch (error) {

            console.error(error);

        }

        finally {

            setLoading(false);

        }

    };

    useEffect(() => {

        loadCategories();

    }, []);

    return (

        <>
            <Navbar />

            <main className="pt-28 bg-slate-50 min-h-screen">

                <section className="max-w-7xl mx-auto px-6 py-10">

                    <p className="text-5xl font-bold">

                        Explore books by category

                    </p>

                    <p className="mt-3 text-slate-500 text-lg">

                        Browse our collection grouped by genre and topic

                    </p>

                    {loading ? (

                        <div className="mt-12 text-center">

                            Loading...

                        </div>

                    ) : (

                        <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 mt-12">

                            {categories.map((category) => (

                                <CategoryCard

                                    key={category.name}

                                    category={category}

                                />

                            ))}

                        </div>

                    )}

                </section>

            </main>

            <Footer />

        </>

    );

}