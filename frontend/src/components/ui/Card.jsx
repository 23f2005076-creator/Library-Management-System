import clsx from "clsx";

function Card({
  children,
  className = "",
  hover = false,
  padding = "md",
  ...props
}) {

  const paddings = {
    sm: "p-4",
    md: "p-6",
    lg: "p-8",
  };

  return (

    <div
      className={clsx(
        `
        rounded-xl
        bg-white
        border
        border-slate-200
        shadow-sm
        transition-shadow
        duration-150
        `,
        hover &&
        `
        hover:shadow-md
        hover:border-slate-300
        `,
        paddings[padding],
        className
      )}
      {...props}
    >

      {children}

    </div>

  );

}

export default Card;