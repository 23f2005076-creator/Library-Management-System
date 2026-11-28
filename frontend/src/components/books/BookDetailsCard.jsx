import {
  BookOpen,
  User,
  Globe,
  Hash,
  Calendar,
  Layers,
  Sparkles,
  BookmarkPlus,
  Tablet,
  Crown,
  Unlock,
} from "lucide-react";
import { useState } from "react";
import { useSettings } from "../../hooks/useSettings";

function BookDetailsCard({
  book,
  onBorrow,
  onReserve,
  isAuthenticated = true,
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const { maintenanceMode } = useSettings();
  const hasCover = book.cover_image && !imgFailed;
  const isAvailable = book.available_copies > 0;

  return (
    <div className="grid lg:grid-cols-3 gap-10">

      {/* Left */}

      <div>

        <div
          className="
            relative
            h-[500px]
            rounded-3xl
            overflow-hidden
            bg-gradient-to-br
            from-indigo-600
            via-violet-600
            to-cyan-600
            shadow-xl
          "
        >
          {hasCover ? (
            <img
              src={book.cover_image}
              alt={book.title}
              onError={() => setImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <BookOpen size={120} className="text-white" />
            </div>
          )}
        </div>

      </div>

      {/* Right */}

      <div className="lg:col-span-2">

        <span
          className="
            inline-block
            px-4
            py-2
            rounded-full
            bg-indigo-100
            text-indigo-700
            font-medium
          "
        >
          {book.genre?.name}
        </span>

        {book.is_premium ? (
          <span
            className="
              inline-flex items-center gap-1.5 ml-3
              px-4 py-2 rounded-full
              bg-amber-100 text-amber-700 font-medium
            "
          >
            <Crown size={16} />
            Premium
          </span>
        ) : (
          <span
            className="
              inline-flex items-center gap-1.5 ml-3
              px-4 py-2 rounded-full
              bg-emerald-100 text-emerald-700 font-medium
            "
          >
            <Unlock size={16} />
            Free
          </span>
        )}

        {book.is_ebook ? (
          <span
            className="
              inline-flex items-center gap-1.5 ml-3
              px-4 py-2 rounded-full
              bg-emerald-100 text-emerald-700 font-medium
            "
          >
            <Tablet size={16} />
            E-book Available
          </span>
        ) : (
          <span
            className="
              inline-flex items-center gap-1.5 ml-3
              px-4 py-2 rounded-full
              bg-slate-100 text-slate-500 font-medium
            "
          >
            <Tablet size={16} />
            No E-book Available
          </span>
        )}

        <h1
          className="
            font-display
            text-5xl
            font-black
            mt-5
            text-slate-900
          "
        >
          {book.title}
        </h1>

        <div
          className="
            mt-6
            space-y-4
            text-slate-600
          "
        >

          <p className="flex items-center gap-3">
            <User size={20} />
            <strong>Author:</strong>
            {book.author}
          </p>

          <p className="flex items-center gap-3">
            <Globe size={20} />
            <strong>Language:</strong>
            {book.language?.name}
          </p>

          <p className="flex items-center gap-3">
            <Hash size={20} />
            <strong>ISBN:</strong>
            {book.isbn}
          </p>

          <p className="flex items-center gap-3">
            <Calendar size={20} />
            <strong>Published:</strong>
            {book.published_year}
          </p>

          <p className="flex items-center gap-3">
            <Layers size={20} />
            <strong>Copies:</strong>
            {book.available_copies} /
            {book.total_copies}
          </p>

        </div>

        <div className="mt-8">

          <h3 className="font-display font-bold text-xl">

            Description

          </h3>

          <p
            className="
              mt-3
              leading-8
              text-slate-600
            "
          >
            {book.description}
          </p>

        </div>

        {isAuthenticated && (
          <div
            className="
              flex
              gap-4
              mt-10
            "
          >

            {book.is_ebook || isAvailable ? (
              <button
                onClick={onBorrow}
                disabled={maintenanceMode}
                title={maintenanceMode ? "Unavailable during maintenance" : undefined}
                className="
                  px-8
                  py-4
                  rounded-2xl
                  bg-gradient-to-r
                  from-indigo-600
                  to-violet-600
                  text-white
                  font-semibold
                  shadow-lg
                  hover:shadow-xl
                  hover:opacity-95
                  transition
                  flex
                  items-center
                  gap-2
                  disabled:opacity-50
                  disabled:cursor-not-allowed
                  disabled:hover:shadow-lg
                  disabled:hover:opacity-50
                "
              >
                <Sparkles size={18} />
                Request Borrow
              </button>
            ) : (
              <button
                onClick={onReserve}
                disabled={maintenanceMode}
                title={maintenanceMode ? "Unavailable during maintenance" : undefined}
                className="
                  px-8
                  py-4
                  rounded-2xl
                  border
                  border-slate-300
                  hover:bg-slate-100
                  transition
                  flex
                  items-center
                  gap-2
                  font-medium
                  disabled:opacity-50
                  disabled:cursor-not-allowed
                  disabled:hover:bg-transparent
                "
              >
                <BookmarkPlus size={18} />
                Reserve Book
              </button>
            )}

            {maintenanceMode && (
              <p className="text-sm text-amber-600 self-center">
                Borrowing and reservations are paused during maintenance.
              </p>
            )}

          </div>
        )}

      </div>

    </div>
  );
}

export default BookDetailsCard;
