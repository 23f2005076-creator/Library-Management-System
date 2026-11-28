import clsx from "clsx";
import { forwardRef } from "react";
import { ChevronDown } from "lucide-react";

const Select = forwardRef(function Select(
  { label, options, error, helperText, placeholder = "Select...", className = "", ...props },
  ref
) {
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
          relative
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
        <select
          ref={ref}
          className="
            flex-1
            h-14
            pl-5
            pr-10
            rounded-2xl
            bg-transparent
            outline-none
            text-slate-800
            appearance-none
          "
          {...props}
        >
          <option value="">{placeholder}</option>

          {options.map((option) => {
            // Supports plain strings (value === label) and
            // {value, label} objects (e.g. a catalog id + display name).
            const value = typeof option === "object" ? option.value : option;
            const text = typeof option === "object" ? option.label : option;

            return (
              <option key={value} value={value}>
                {text}
              </option>
            );
          })}
        </select>

        <ChevronDown
          size={18}
          className="pointer-events-none absolute right-4 text-slate-400"
        />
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
});

export default Select;
