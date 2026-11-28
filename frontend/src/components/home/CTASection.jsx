import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useSettings } from "../../hooks/useSettings";

function CTASection() {
  const { libraryName } = useSettings();

  return (
    <section className="py-28 bg-white">

      <div className="max-w-7xl mx-auto px-6">

        <div
          className="
            relative
            overflow-hidden
            rounded-[40px]
            bg-gradient-to-r
            from-blue-600
            via-indigo-600
            to-blue-700
            px-10
            py-20
            text-center
            text-white
            shadow-2xl
          "
        >

          {/* Background Blur */}

          <div className="absolute -top-20 -left-20 w-72 h-72 rounded-full bg-white/10 blur-3xl"></div>

          <div className="absolute -bottom-20 -right-20 w-80 h-80 rounded-full bg-white/10 blur-3xl"></div>

          <div className="relative">

            <span className="uppercase tracking-[5px] font-semibold text-blue-100">
              Join {libraryName} Today
            </span>

            <h2 className="mt-6 text-5xl lg:text-6xl font-black leading-tight">

              Ready To Start

              <br />

              Your Reading Journey?

            </h2>

            <p className="mt-8 max-w-2xl mx-auto text-xl text-blue-100 leading-9">

              Discover thousands of books,
              reserve instantly,
              borrow online,
              and manage your complete
              library experience from anywhere.

            </p>

            <div className="mt-12 flex justify-center gap-6 flex-wrap">

              <Link
                to="/register"
                className="
                  inline-flex
                  items-center
                  gap-3
                  bg-white
                  text-blue-700
                  px-8
                  py-4
                  rounded-2xl
                  font-semibold
                  hover:scale-105
                  transition-all
                "
              >
                Register Now

                <ArrowRight size={20} />

              </Link>

              <Link
                to="/books"
                className="
                  inline-flex
                  items-center
                  gap-3
                  border
                  border-white/40
                  px-8
                  py-4
                  rounded-2xl
                  font-semibold
                  hover:bg-white/10
                  transition-all
                "
              >
                Browse Books
              </Link>

            </div>

          </div>

        </div>

      </div>

    </section>
  );
}

export default CTASection;