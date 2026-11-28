import { Link } from "react-router-dom";
import {
  BrainCircuit,
  Briefcase,
  BookMarked,
  ShieldCheck,
  Database,
  Wand2,
  BookOpen,
  Code2,
  HeartHandshake,
  Layers,
  ArrowRight,
} from "lucide-react";

const CATEGORY_STYLES = {
  "ai": {
    icon: BrainCircuit,
    gradient: "from-fuchsia-500 to-indigo-600",
    tint: "bg-fuchsia-50",
  },
  "business": {
    icon: Briefcase,
    gradient: "from-amber-500 to-orange-600",
    tint: "bg-amber-50",
  },
  "classic": {
    icon: BookMarked,
    gradient: "from-rose-500 to-red-600",
    tint: "bg-rose-50",
  },
  "cyber security": {
    icon: ShieldCheck,
    gradient: "from-emerald-500 to-teal-600",
    tint: "bg-emerald-50",
  },
  "data science": {
    icon: Database,
    gradient: "from-sky-500 to-blue-600",
    tint: "bg-sky-50",
  },
  "fantasy": {
    icon: Wand2,
    gradient: "from-violet-500 to-purple-600",
    tint: "bg-violet-50",
  },
  "fiction": {
    icon: BookOpen,
    gradient: "from-pink-500 to-rose-600",
    tint: "bg-pink-50",
  },
  "programming": {
    icon: Code2,
    gradient: "from-cyan-500 to-indigo-600",
    tint: "bg-cyan-50",
  },
  "self help": {
    icon: HeartHandshake,
    gradient: "from-lime-500 to-emerald-600",
    tint: "bg-lime-50",
  },
};

const DEFAULT_STYLE = {
  icon: Layers,
  gradient: "from-indigo-500 to-violet-600",
  tint: "bg-indigo-50",
};

function CategoryCard({ category }) {
  const style =
    CATEGORY_STYLES[category.name?.trim().toLowerCase()] || DEFAULT_STYLE;
  const Icon = style.icon;

  return (
    <Link
      to={`/books?genre=${encodeURIComponent(category.name)}`}
      className="
        card-glow
        group
        relative
        bg-white
        rounded-2xl
        shadow-sm
        border
        border-slate-200
        overflow-hidden
        hover:shadow-xl
        hover:-translate-y-1
        transition-all
        duration-300
        cursor-pointer
      "
    >
      <div
        className={`
          relative h-32 w-full
          bg-gradient-to-br ${style.gradient}
          flex items-center justify-center
          overflow-hidden
        `}
      >
        <div className="absolute -right-4 -top-4 w-24 h-24 rounded-full bg-white/10" />
        <div className="absolute -left-6 -bottom-8 w-24 h-24 rounded-full bg-white/10" />

        <div
          className="
            relative z-10
            w-16 h-16
            rounded-2xl
            bg-white/20
            backdrop-blur-sm
            flex items-center justify-center
            group-hover:scale-110
            transition-transform
            duration-300
          "
        >
          <Icon className="text-white" size={30} strokeWidth={2} />
        </div>
      </div>

      <div className="p-6 text-center">
        <h2 className="font-display text-xl font-semibold text-slate-900">
          {category.name}
        </h2>

        <p className="mt-1 text-slate-500">{category.count} Books</p>

        <div className="mt-3 flex items-center justify-center gap-1 text-sm font-medium text-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity">
          Browse
          <ArrowRight
            size={14}
            className="group-hover:translate-x-1 transition-transform"
          />
        </div>
      </div>
    </Link>
  );
}

export default CategoryCard;
