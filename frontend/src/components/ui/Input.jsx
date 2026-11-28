import clsx from "clsx";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

function Input({
  label,
  type = "text",
  placeholder,
  error,
  helperText,
  icon,
  className = "",
  ...props
}) {
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = type === "password";

  return (
    <div className="w-full">

      {label && (
        <label className="mb-2 block text-sm font-semibold text-slate-700">
          {label}
        </label>
      )}

      <div
        className={clsx(
          `
          flex
          items-center
          rounded-2xl
          border
          bg-white
          shadow-sm
          transition-all
          duration-300
          `,
          error
            ? `
              border-red-500
              ring-2
              ring-red-100
              `
            : `
              border-slate-200
              hover:border-blue-300
              focus-within:border-blue-600
              focus-within:ring-4
              focus-within:ring-blue-100
              `,
          className
        )}
      >
        {icon && (
          <div className="pl-5 text-slate-400">
            {icon}
          </div>
        )}

        <input
          type={
            isPassword
              ? showPassword
                ? "text"
                : "password"
              : type
          }
          placeholder={placeholder}
          className="
            flex-1
            h-14
            px-5
            rounded-2xl
            bg-transparent
            outline-none
            text-slate-800
            placeholder:text-slate-400
          "
          {...props}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() =>
              setShowPassword(!showPassword)
            }
            className="
              px-5
              text-slate-400
              hover:text-blue-600
              transition
            "
          >
            {showPassword ? (
              <EyeOff size={20} />
            ) : (
              <Eye size={20} />
            )}
          </button>
        )}
      </div>

      {error && (
        <p className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {!error && helperText && (
        <p className="mt-2 text-sm text-slate-500">
          {helperText}
        </p>
      )}
    </div>
  );
}

export default Input;