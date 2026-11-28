import {
  BookOpen,
  CalendarClock,
  Bell,
  History,
  CreditCard,
  ShieldCheck,
} from "lucide-react";
import { useSettings } from "../../hooks/useSettings";

const features = [
  {
    title: "Borrow Instantly",
    description:
      "Borrow books online in just a few clicks without waiting in long queues.",
    icon: BookOpen,
    color: "text-blue-600",
    bg: "bg-blue-50",
  },
  {
    title: "Reserve Books",
    description:
      "Reserve unavailable books and get notified the moment they're available.",
    icon: CalendarClock,
    color: "text-purple-600",
    bg: "bg-purple-50",
  },
  {
    title: "Smart Notifications",
    description:
      "Receive reminders for due dates, reservations and important updates.",
    icon: Bell,
    color: "text-orange-500",
    bg: "bg-orange-50",
  },
  {
    title: "Reading History",
    description:
      "Track every borrowed book and maintain your complete reading journey.",
    icon: History,
    color: "text-green-600",
    bg: "bg-green-50",
  },
  {
    title: "Digital Membership",
    description:
      "Access your membership digitally without carrying physical cards.",
    icon: CreditCard,
    color: "text-pink-600",
    bg: "bg-pink-50",
  },
  {
    title: "Secure Platform",
    description:
      "Built with authentication, role-based access and secure data management.",
    icon: ShieldCheck,
    color: "text-cyan-600",
    bg: "bg-cyan-50",
  },
];

function FeaturesSection() {
  const { libraryName } = useSettings();

  return (
    <section className="bg-white py-28">

      <div className="max-w-7xl mx-auto px-6">

        {/* Heading */}

        <div className="text-center max-w-3xl mx-auto">

          <span className="text-blue-600 font-semibold tracking-widest uppercase">
            Why Choose {libraryName}
          </span>

          <h2 className="mt-4 text-5xl font-bold text-slate-900">
            Everything You Need
            <br />
            In One Library Platform
          </h2>

          <p className="mt-6 text-lg text-slate-500">
            {libraryName} simplifies library management for students,
            librarians and administrators with a fast, secure
            and modern experience.
          </p>

        </div>

        {/* Feature Cards */}

        <div className="grid lg:grid-cols-3 md:grid-cols-2 gap-8 mt-20">

          {features.map((feature, index) => {

            const Icon = feature.icon;

            return (

              <div
                key={index}
                className="
                  group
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

                <div
                  className={`
                    w-16
                    h-16
                    rounded-2xl
                    flex
                    items-center
                    justify-center
                    ${feature.bg}
                    ${feature.color}
                  `}
                >
                  <Icon size={30} />
                </div>

                <h3 className="mt-8 text-2xl font-bold text-slate-900">
                  {feature.title}
                </h3>

                <p className="mt-4 text-slate-500 leading-8">
                  {feature.description}
                </p>

              </div>

            );
          })}

        </div>

      </div>

    </section>
  );
}

export default FeaturesSection;