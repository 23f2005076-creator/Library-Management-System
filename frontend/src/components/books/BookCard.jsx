import { BookOpen, Eye, Sparkles, Crown, Unlock, Tablet } from "lucide-react";
import { Link } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../../hooks/useAuth";

function BookCard({ book, detailsTo }) {
  const [imgFailed, setImgFailed] = useState(false);
  const { isAuthenticated } = useAuth();
  const hasCover = book.cover_image && !imgFailed;
  const href = detailsTo || `/member/book-details/${book.id}`;

  return (
    <div
      className="
        card-glow
        group
        relative
        bg-white
        rounded-3xl
        shadow-sm
        border
        border-slate-200
        overflow-hidden
        hover:shadow-2xl
        hover:-translate-y-1.5
        transition-all
        duration-300
      "
    >
      {/* Cover */}

      <div className="relative h-64 overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-600">
        {hasCover && (
          <img
            src={book.cover_image}
            alt={book.title}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="
              absolute inset-0 w-full h-full object-cover
              transition-transform duration-500
              group-hover:scale-105
            "
          />
        )}

        {!hasCover && (
          <div className="absolute inset-0 flex items-center justify-center">
            <BookOpen size={64} className="text-white/90" />
          </div>
        )}

        {/* Bottom gradient for legibility */}
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/60 to-transparent" />

        {/* Genre chip */}
        {book.genre && (
          <span
            className="
              absolute top-3 left-3
              glass
              text-slate-800
              text-xs font-semibold
              px-3 py-1.5
              rounded-full
              shadow
            "
          >
            {book.genre.name}
          </span>
        )}

        {/* Free / Premium chip */}
        <span
          className={`
            absolute bottom-3 left-3
            text-xs font-semibold
            px-3 py-1.5
            rounded-full
            shadow
            flex items-center gap-1.5
            ${
              book.is_premium
                ? "bg-amber-500/90 text-white"
                : "bg-emerald-500/90 text-white"
            }
          `}
        >
          {book.is_premium ? <Crown size={12} /> : <Unlock size={12} />}
          {book.is_premium ? "Premium" : "Free"}
        </span>

        {/* Availability chip */}
        <span
          className={`
            absolute top-3 right-3
            text-xs font-semibold
            px-3 py-1.5
            rounded-full
            shadow
            flex items-center gap-1.5
            ${
              book.available_copies > 0
                ? "bg-emerald-500/90 text-white"
                : "bg-rose-500/90 text-white"
            }
          `}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-white" />
          {book.available_copies > 0 ? "Available" : "Out of Stock"}
        </span>
      </div>

      {/* Content */}

      <div className="p-6">
        <h2 className="font-display text-xl font-bold text-slate-900 line-clamp-1">
          {book.title}
        </h2>

        <p className="text-slate-500 mt-1">{book.author}</p>

        <span
          className={`
            inline-flex items-center gap-1.5 mt-3
            text-xs font-semibold px-2.5 py-1 rounded-full
            ${
              book.is_ebook
                ? "bg-indigo-50 text-indigo-600"
                : "bg-slate-100 text-slate-400"
            }
          `}
        >
          <Tablet size={12} />
          {book.is_ebook ? "E-book Available" : "Physical Only"}
        </span>

        <div className="flex flex-wrap gap-2 mt-3">
          {book.language && (
            <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-sm">
              {book.language.name}
            </span>
          )}
          {book.published_year && (
            <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-sm">
              {book.published_year}
            </span>
          )}
        </div>

        <div className="flex gap-3 mt-6">
          <Link
            to={href}
            className="
              flex-1
              rounded-xl
              border
              border-slate-300
              py-3
              flex
              items-center
              justify-center
              gap-2
              font-medium
              hover:bg-slate-100
              transition
            "
          >
            <Eye size={18} />
            Details
          </Link>

          {isAuthenticated && (
            <Link
              to={href}
              className="
                flex-1
                rounded-xl
                bg-gradient-to-r
                from-indigo-600
                to-violet-600
                text-white
                font-semibold
                py-3
                flex
                items-center
                justify-center
                gap-1.5
                shadow-md
                hover:shadow-lg
                hover:opacity-95
                transition
              "
            >
              <Sparkles size={16} />
              Borrow
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export default BookCard;
