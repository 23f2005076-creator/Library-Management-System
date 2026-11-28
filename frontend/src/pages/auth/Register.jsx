import { User, Mail, Phone, Lock } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";

import AuthLayout from "../../layouts/AuthLayout";

import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";

import { registerUser } from "../../services/authService";
import { useSettings } from "../../hooks/useSettings";

function Register() {

  const navigate = useNavigate();
  const { libraryName } = useSettings();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm();

  const onSubmit = async (data) => {
    try {

      const payload = {
        full_name: data.full_name,
        email: data.email,
        phone: data.phone,
        password: data.password,
      };

      await registerUser(payload);

      toast.success("Account created successfully!");

      toast.success("Account created successfully!");

      setTimeout(() => {
        navigate("/login");
      }, 1500);

    } catch (error) {

      toast.error(
        error.response?.data?.detail ||
        error.message ||
        "Something went wrong. Please try again."
      );

    }
  };


  return (
    <AuthLayout>

      <Card padding="lg">

        <div className="text-center">

          <h1 className="text-4xl font-bold text-slate-900">
            Create Account 🚀
          </h1>

          <p className="text-slate-500 mt-3">
            Join {libraryName} and start your reading journey.
          </p>

        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="mt-8 space-y-5"
        >

          <Input
            label="Full Name"
            placeholder="Enter your full name"
            icon={<User size={18} />}
            error={errors.full_name?.message}
            {...register("full_name", {
              required: "Full name is required",
            })}
          />

          <Input
            label="Email"
            type="email"
            placeholder="Enter your email"
            icon={<Mail size={18} />}
            error={errors.email?.message}
            {...register("email", {
              required: "Email is required",
              pattern: {
                value: /^\S+@\S+\.\S+$/,
                message: "Invalid email address",
              },
            })}
          />

          <Input
            label="Phone Number"
            placeholder="Enter your phone number"
            icon={<Phone size={18} />}
            error={errors.phone?.message}
            {...register("phone", {
              required: "Phone number is required",
              pattern: {
                value: /^[0-9]{10}$/,
                message: "Enter a valid 10-digit phone number",
              },
            })}
          />

          <Input
            label="Password"
            type="password"
            placeholder="Create password"
            icon={<Lock size={18} />}
            error={errors.password?.message}
            {...register("password", {
              required: "Password is required",
              minLength: {
                value: 8,
                message: "Password must be at least 8 characters",
              },
              maxLength: {
                value: 32,
                message: "Password cannot exceed 32 characters",
              },
            })}
          />

          <Input
            label="Confirm Password"
            type="password"
            placeholder="Confirm password"
            icon={<Lock size={18} />}
            error={errors.confirmPassword?.message}
            {...register("confirmPassword", {
              required: "Confirm your password",
              validate: (value) =>
                value === watch("password") ||
                "Passwords do not match",
            })}
          />

          <label className="flex items-center gap-3 text-sm text-slate-600">

            <input
              type="checkbox"
              className="rounded"
              {...register("terms", {
                required: "You must accept the Terms & Conditions",
              })}
            />

            I agree to the Terms & Conditions

          </label>

          {errors.terms && (
            <p className="text-sm text-red-600">
              {errors.terms.message}
            </p>
          )}

          <Button
            type="submit"
            className="w-full"
            size="lg"
            loading={isSubmitting}
          >
            Create Account
          </Button>

        </form>

        <p className="text-center mt-8 text-slate-500">

          Already have an account?

          <Link
            to="/login"
            className="text-blue-600 font-semibold ml-2 hover:underline"
          >
            Login
          </Link>

        </p>

      </Card>

    </AuthLayout>
  );
}

export default Register;