import { Link } from "react-router-dom";
import BrandMark from "../common/BrandMark";
import { useSettings } from "../../hooks/useSettings";

function AuthBanner() {
  const { libraryName } = useSettings();

  return (
    <div
      className="
      hidden
      lg:flex
      relative
      bg-slate-900
      text-white
      p-16
      flex-col
      justify-between
      overflow-hidden
    "
    >
      {/* subtle glow, not a full blob */}
      <div
        className="
          pointer-events-none
          absolute
          -top-24
          -left-24
          w-[420px]
          h-[420px]
          rounded-full
          bg-indigo-500/10
          blur-3xl
        "
      />

      {/* Logo */}

      <div className="relative flex items-center gap-3">

        <Link to="/" className="w-11 h-11 rounded-lg border border-indigo-400/40 flex items-center justify-center">

          <BrandMark size={20} className="text-indigo-300" />

        </Link>

        <div>

          <h1 className="font-display text-lg font-semibold">

            {libraryName}

          </h1>

          <p className="text-sm text-slate-400">

            Modern Digital Library

          </p>

        </div>

      </div>

      {/* Center */}

      <div className="relative">

        <h2 className="font-reading text-4xl font-medium leading-snug text-white">

          Every book you've
          <br />
          borrowed, remembered.

        </h2>

        <p className="mt-4 text-slate-400 max-w-sm">

          Track holds, renewals, and reservations across the library
          in one place.

        </p>

      </div>

      {/* Bottom */}

      <div className="relative border-l-2 border-indigo-400/40 pl-4">

        <p className="text-slate-300">

          "A reader lives a thousand lives before he dies."

        </p>

        <p className="mt-2 text-sm text-slate-500">

          — George R. R. Martin

        </p>

      </div>

    </div>
  );
}

export default AuthBanner;