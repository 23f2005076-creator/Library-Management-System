import { Link } from "react-router-dom";
import BrandMark from "../common/BrandMark";
import { useSettings } from "../../hooks/useSettings";

const QUICK_LINKS = [
  { label: "Home", to: "/" },
  { label: "Books", to: "/books" },
  { label: "About", to: "/about" },
  { label: "Contact", to: "/contact" },
];

function Footer() {
  const { libraryName } = useSettings();

  return (
    <footer className="bg-slate-900 text-white">

      <div className="max-w-7xl mx-auto px-8 py-12">

        <div className="grid md:grid-cols-2 gap-10">

          <div>

            <div className="flex items-center gap-3">

              <div className="w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-500 flex items-center justify-center">
                <BrandMark size={20} className="text-white" />
              </div>

              <h2 className="text-3xl font-bold">

                {libraryName}

              </h2>

            </div>

            <p className="mt-3 text-gray-400">

              Modern Library Management Platform

            </p>

          </div>

          <div>

            <h3 className="font-semibold">

              Quick Links

            </h3>

            <ul className="mt-4 space-y-2 text-gray-400">

              {QUICK_LINKS.map((link) => (
                <li key={link.label}>
                  <Link to={link.to} className="hover:text-white transition">
                    {link.label}
                  </Link>
                </li>
              ))}

            </ul>

          </div>

        </div>

        <hr className="my-8 border-gray-700" />

        <p className="text-center text-gray-500">

          © 2026 {libraryName}. All Rights Reserved.

        </p>

      </div>

    </footer>
  );
}

export default Footer;