import { useState } from "react";

export default function BookFilters({ onSearch }) {

    const [filters, setFilters] = useState({

        title: "",

        author: "",

        genre: "",

        language: "",

    });

    const handleChange = (e) => {

        setFilters({

            ...filters,

            [e.target.name]: e.target.value,

        });

    };

    return (

        <div className="bg-white rounded-2xl shadow border p-6 mb-12">

            <div className="grid md:grid-cols-4 gap-4">

                <input

                    className="border rounded-xl p-3"

                    placeholder="Search title"

                    name="title"

                    value={filters.title}

                    onChange={handleChange}

                />

                <input

                    className="border rounded-xl p-3"

                    placeholder="Author"

                    name="author"

                    value={filters.author}

                    onChange={handleChange}

                />

                <input

                    className="border rounded-xl p-3"

                    placeholder="Genre"

                    name="genre"

                    value={filters.genre}

                    onChange={handleChange}

                />

                <input

                    className="border rounded-xl p-3"

                    placeholder="Language"

                    name="language"

                    value={filters.language}

                    onChange={handleChange}

                />

            </div>

            <button

                onClick={() => onSearch(filters)}

                className="mt-6 bg-blue-600 text-white px-8 py-3 rounded-xl"

            >

                Search

            </button>

        </div>

    );

}