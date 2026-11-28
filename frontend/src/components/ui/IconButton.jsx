function IconButton({ variant = "default", onClick, title, children }) {

  const variants = {
    default:
      "bg-slate-100 text-slate-600 hover:bg-slate-900 hover:text-white",
    danger:
      "bg-red-50 text-red-600 hover:bg-red-600 hover:text-white",
  };

  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors duration-150 ${variants[variant]}`}
    >
      {children}
    </button>
  );

}

export default IconButton;
