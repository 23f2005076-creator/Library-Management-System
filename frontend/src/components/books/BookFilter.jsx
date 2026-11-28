import { useEffect, useState } from "react";
import { genreCatalog, languageCatalog } from "../../services/catalogService";

function BookFilter({
  genre,
  language,
  access,
  onGenreChange,
  onLanguageChange,
  onAccessChange,
}) {
  const [genreOptions, setGenreOptions] = useState([]);
  const [languageOptions, setLanguageOptions] = useState([]);

  useEffect(() => {
    // This filter passes genre/language as name strings (?genre=Programming),
    // matching the search API's existing contract, so only names are needed here.
    genreCatalog
      .list({ include_inactive: false })
      .then((items) => setGenreOptions(items.map((item) => item.name)))
      .catch(() => setGenreOptions([]));

    languageCatalog
      .list({ include_inactive: false })
      .then((items) => setLanguageOptions(items.map((item) => item.name)))
      .catch(() => setLanguageOptions([]));
  }, []);

  return (
    <div className="flex flex-wrap gap-4">

      <select
        value={genre}
        onChange={(e) =>
          onGenreChange(e.target.value)
        }
        className="
          px-5
          py-3
          rounded-xl
          border
          border-slate-300
          bg-white
        "
      >
        <option value="">
          All Genres
        </option>

        {genreOptions.map((option) => (
          <option key={option}>
            {option}
          </option>
        ))}

      </select>

      <select
        value={language}
        onChange={(e) =>
          onLanguageChange(e.target.value)
        }
        className="
          px-5
          py-3
          rounded-xl
          border
          border-slate-300
          bg-white
        "
      >
        <option value="">
          All Languages
        </option>

        {languageOptions.map((option) => (
          <option key={option}>
            {option}
          </option>
        ))}

      </select>

      <select
        value={access}
        onChange={(e) =>
          onAccessChange(e.target.value)
        }
        className="
          px-5
          py-3
          rounded-xl
          border
          border-slate-300
          bg-white
        "
      >
        <option value="">
          Free &amp; Premium
        </option>

        <option value="free">
          Free Books
        </option>

        <option value="premium">
          Premium Books
        </option>

      </select>

    </div>
  );
}

export default BookFilter;
