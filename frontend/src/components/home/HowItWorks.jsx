import {
  UserPlus,
  Search,
  BookOpen,
  RotateCcw,
} from "lucide-react";
import { useSettings } from "../../hooks/useSettings";

const steps = [
  {
    id: "01",
    title: "Create Account",
    description:
      "Register as a library member and get instant access to thousands of books.",
    icon: UserPlus,
    color: "bg-blue-100 text-blue-600",
  },
  {
    id: "02",
    title: "Search Books",
    description:
      "Find books by title, author, genre or ISBN using our smart search.",
    icon: Search,
    color: "bg-green-100 text-green-600",
  },
  {
    id: "03",
    title: "Borrow Instantly",
    description:
      "Borrow or reserve your favourite books in just a few clicks.",
    icon: BookOpen,
    color: "bg-purple-100 text-purple-600",
  },
  {
    id: "04",
    title: "Return & Repeat",
    description:
      "Return books on time and continue exploring our growing collection.",
    icon: RotateCcw,
    color: "bg-orange-100 text-orange-600",
  },
];

function HowItWorks() {
  const { libraryName } = useSettings();

  return (
    <section className="py-28 bg-slate-50">

      <div className="max-w-7xl mx-auto px-6">

        <div className="text-center max-w-3xl mx-auto">

          <span className="uppercase tracking-widest text-blue-600 font-semibold">
            Simple Process
          </span>

          <h2 className="text-5xl font-bold mt-4 text-slate-900">
            How {libraryName} Works
          </h2>

          <p className="mt-5 text-slate-500 text-lg">
            Borrowing books has never been easier.
            Just follow these four simple steps.
          </p>

        </div>

        <div className="grid lg:grid-cols-4 md:grid-cols-2 gap-8 mt-20">

          {steps.map((step) => {

            const Icon = step.icon;

            return (

              <div
                key={step.id}
                className="
                  relative
                  bg-white
                  rounded-3xl
                  border
                  border-slate-200
                  p-8
                  shadow-sm
                  hover:shadow-xl
                  hover:-translate-y-2
                  transition-all
                  duration-300
                "
              >

                <span
                  className="
                    absolute
                    top-6
                    right-6
                    text-5xl
                    font-black
                    text-slate-100
                  "
                >
                  {step.id}
                </span>

                <div
                  className={`
                    w-16
                    h-16
                    rounded-2xl
                    flex
                    items-center
                    justify-center
                    ${step.color}
                  `}
                >
                  <Icon size={30} />
                </div>

                <h3 className="mt-8 text-2xl font-bold text-slate-900">
                  {step.title}
                </h3>

                <p className="mt-4 text-slate-500 leading-8">
                  {step.description}
                </p>

              </div>

            );
          })}

        </div>

      </div>

    </section>
  );
}

export default HowItWorks;