import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { useSettings } from "../hooks/useSettings";

export default function About() {
    const { libraryName } = useSettings();

    return (
        <>
            <Navbar />

            <main className="pt-28 bg-slate-50 min-h-screen">

                <section className="max-w-5xl mx-auto px-6 py-14">

                    <h1 className="text-5xl font-bold">
                        About {libraryName}
                    </h1>

                    <p className="mt-6 text-lg leading-9 text-slate-600">

                        {libraryName} is a modern digital library management platform
                        built to simplify book borrowing, reservations,
                        membership management and library administration.

                    </p>

                    <div className="grid md:grid-cols-3 gap-8 mt-14">

                        <div className="bg-white rounded-2xl shadow-sm p-8">

                            <h2 className="text-2xl font-bold">

                                Books

                            </h2>

                            <p className="mt-3 text-slate-600">

                                Thousands of books across multiple categories.

                            </p>

                        </div>

                        <div className="bg-white rounded-2xl shadow-sm p-8">

                            <h2 className="text-2xl font-bold">

                                Members

                            </h2>

                            <p className="mt-3 text-slate-600">

                                Digital membership and borrowing made easy.

                            </p>

                        </div>

                        <div className="bg-white rounded-2xl shadow-sm p-8">

                            <h2 className="text-2xl font-bold">

                                Secure

                            </h2>

                            <p className="mt-3 text-slate-600">

                                Role-based authentication with secure APIs.

                            </p>

                        </div>

                    </div>

                </section>

            </main>

            <Footer />
        </>
    );
}