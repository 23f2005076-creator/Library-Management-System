import { Link } from "react-router-dom";

function Unauthorized() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-6">

      <div className="text-center">

        <h1 className="text-7xl font-black text-red-600">
          403
        </h1>

        <h2 className="mt-4 text-3xl font-bold text-slate-900">
          Access Denied
        </h2>

        <p className="mt-4 text-slate-500">
          You don't have permission to access this page.
        </p>

        <Link
          to="/"
          className="
            inline-block
            mt-8
            px-6
            py-3
            rounded-xl
            bg-blue-600
            text-white
            hover:bg-blue-700
            transition
          "
        >
          Back to Home
        </Link>

      </div>

    </div>
  );
}

export default Unauthorized;