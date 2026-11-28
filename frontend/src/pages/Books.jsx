import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import FeaturedBooks from "../components/home/FeaturedBooks";

export default function Books() {

    return (

        <>

            <Navbar/>

            <main className="pt-8 bg-slate-50 min-h-screen">

                <FeaturedBooks/>

            </main>

            <Footer/>

        </>

    );

}