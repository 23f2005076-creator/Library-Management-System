import clsx from "clsx";

function Button({
  children,
  variant = "primary",
  size = "md",
  icon,
  loading = false,
  disabled = false,
  className = "",
  ...props
}) {
  const variants = {
    primary:
      `
      bg-gradient-to-r
      from-blue-600
      to-indigo-600
      hover:from-blue-700
      hover:to-indigo-700
      text-white
      shadow-md
      hover:shadow-xl
      `,

    secondary:
      `
      bg-slate-900
      hover:bg-slate-800
      text-white
      shadow-md
      hover:shadow-xl
      `,

    outline:
      `
      bg-white
      border
      border-slate-300
      text-slate-700
      hover:bg-slate-50
      hover:border-blue-500
      hover:text-blue-600
      `,

    danger:
      `
      bg-red-600
      hover:bg-red-700
      text-white
      shadow-md
      hover:shadow-xl
      `,
  };

  const sizes = {
    sm: "h-10 px-5 text-sm",

    md: "h-12 px-7 text-base",

    lg: "h-14 px-9 text-lg",
  };

  return (
    <button
      disabled={disabled || loading}
      className={clsx(
        `
        inline-flex
        items-center
        justify-center
        gap-2
        rounded-2xl
        font-semibold
        transition-all
        duration-300
        active:scale-95
        hover:-translate-y-0.5
        disabled:opacity-50
        disabled:cursor-not-allowed
        whitespace-nowrap
        `,
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading ? "Loading..." : children}

      {!loading && icon}
    </button>
  );
}

export default Button;