import { Search } from "lucide-react";

export default function SearchBar({
  value,
  onChange,
  placeholder = "Search...",
}) {
  return (
    <div className="relative w-full max-w-lg">

      <Search
        size={20}
        className="
          absolute
          left-5
          top-1/2
          -translate-y-1/2
          text-slate-400
          transition-colors
          duration-300
          pointer-events-none
        "
      />

      <input
        type="text"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="
          w-full
          h-14
          pl-14
          pr-5
          rounded-2xl
          bg-white
          border
          border-slate-200
          shadow-sm
          text-slate-700
          placeholder:text-slate-400
          transition-all
          duration-300

          hover:border-blue-300
          hover:shadow-md

          focus:outline-none
          focus:border-blue-500
          focus:ring-4
          focus:ring-blue-100
          focus:shadow-lg
        "
      />

    </div>
  );
}