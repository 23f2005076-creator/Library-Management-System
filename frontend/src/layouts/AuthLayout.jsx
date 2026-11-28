import AuthBanner from "../components/auth/AuthBanner";

function AuthLayout({ children }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">

      <AuthBanner />

      <div className="flex items-center justify-center bg-slate-50 p-10">
        <div className="w-full max-w-md">
          {children}
        </div>
      </div>

    </div>
  );
}

export default AuthLayout;