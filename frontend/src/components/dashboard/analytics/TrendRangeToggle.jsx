function TrendRangeToggle({ value, onChange, options }) {
  return (
    <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1 shrink-0">
      {options.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={`
            px-3 py-1.5 rounded-lg text-xs font-semibold transition
            ${
              value === opt.value
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-slate-500 hover:text-slate-700"
            }
          `}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export default TrendRangeToggle;
