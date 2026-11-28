import { Eye, EyeOff } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { useState } from "react";
import AuthLayout from "../../layouts/AuthLayout";

import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";

import { loginUser } from "../../services/authService";
import { useAuth } from "../../hooks/useAuth";
import { useSettings } from "../../hooks/useSettings";

function Login() {

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get("redirect");

  const { login } = useAuth();
  const { libraryName } = useSettings();

  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  const onSubmit = async (data) => {
    try {

      const response = await loginUser(data);

      login(
        response.access_token,
        response.user
      );

      toast.success("Login Successful!");

      // Only ever follow a same-app relative path, never an absolute
      // URL, so this can't be turned into an open redirect.
      if (redirectTo && redirectTo.startsWith("/")) {
        navigate(redirectTo);
        return;
      }

      switch (response.user.role?.toUpperCase()) {

        case "ADMIN":
          navigate("/admin/dashboard");
          break;

        case "LIBRARIAN":
          navigate("/librarian/dashboard");
          break;

        default:
          navigate("/member/dashboard");

      }

    } catch (error) {

      toast.error(
        error.response?.data?.detail ||
        error.message ||
        "Invalid email or password"
      );

    }
  };

  return (
    <AuthLayout>

      <Card padding="lg" hover={false} className="rounded-xl shadow-sm">

        <h1 className="font-reading text-3xl font-medium text-slate-900">

          Sign in

        </h1>

        <p className="text-slate-500 mt-1">

          Enter your details to continue to {libraryName}

        </p>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="mt-9 space-y-6"
        >

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-2">
              Email
            </label>
            <input
              type="email"
              placeholder="you@email.com"
              className="
                w-full
                border-b
                border-slate-300
                bg-transparent
                pb-2
                text-slate-800
                placeholder:text-slate-400
                outline-none
                transition-colors
                focus:border-indigo-600
              "
              {...register("email", {
                required: "Email is required",
                pattern: {
                  value: /^\S+@\S+\.\S+$/,
                  message: "Invalid email address",
                },
              })}
            />
            {errors.email?.message && (
              <p className="mt-2 text-sm text-red-600">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-2">
              Password
            </label>
            <div className="flex items-end border-b border-slate-300 focus-within:border-indigo-600 transition-colors">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="••••••••••"
                className="
                  flex-1
                  bg-transparent
                  pb-2
                  text-slate-800
                  placeholder:text-slate-400
                  outline-none
                "
                {...register("password", {
                  required: "Password is required",
                })}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="pb-2 text-slate-400 hover:text-indigo-600 transition-colors"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password?.message && (
              <p className="mt-2 text-sm text-red-600">{errors.password.message}</p>
            )}
          </div>

          <div className="flex justify-end">

            <Link
              to="/forgot-password"
              className="text-sm text-indigo-600 hover:underline"
            >
              Forgot Password?
            </Link>

          </div>


          <Button
            type="submit"
            className="w-full"
            size="lg"
            loading={isSubmitting}
          >

            Sign in

          </Button>

        </form>
        <p className="text-center mt-8 text-slate-500">

          Don't have an account?

          <Link
            to="/register"
            className="text-indigo-600 font-semibold ml-2 hover:underline"
          >
            Register
          </Link>

        </p>

      </Card>

    </AuthLayout>
  );
}

export default Login;