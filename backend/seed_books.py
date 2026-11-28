from app.database.database import SessionLocal
from app.models.book import Book
from app.models.genre import Genre
from app.models.language import Language
from app.services.book_service import _resolve_or_create_catalog_id

db = SessionLocal()

books = [

    {
        "title": "Clean Code",
        "author": "Robert C. Martin",
        "isbn": "9780132350884",
        "publisher": "Prentice Hall",
        "genre": "Programming",
        "language": "English",
        "description": (
            "Even bad code can function, but if code isn't clean it can bring "
            "a development organization to its knees. This book introduces "
            "the disciplines, techniques, and tools of writing clean code, "
            "through examples of turning bad code into good code."
        ),
        "published_year": 2008,
        "total_copies": 15,
        "available_copies": 15,
        "shelf_location": "P-01",
        "cover_image": "https://covers.openlibrary.org/b/isbn/9780132350884-L.jpg",
        "is_premium": True,
    },

    {
        "title": "Clean Architecture",
        "author": "Robert C. Martin",
        "isbn": "9780134494166",
        "publisher": "Prentice Hall",
        "genre": "Programming",
        "language": "English",
        "description": (
            "A guide to building robust, maintainable software systems by "
            "focusing on architecture over any single language or framework, "
            "covering component boundaries, layers, and the rules that keep "
            "a codebase flexible as it grows."
        ),
        "published_year": 2017,
        "total_copies": 12,
        "available_copies": 12,
        "shelf_location": "P-02",
        "cover_image": "https://covers.openlibrary.org/b/isbn/9780134494166-L.jpg",
        "is_premium": True,
    },

    {
        "title": "The Pragmatic Programmer",
        "author": "Andrew Hunt",
        "isbn": "9780135957059",
        "publisher": "Addison Wesley",
        "genre": "Programming",
        "language": "English",
        "description": (
            "A field guide to becoming a better programmer, packed with "
            "practical tips on everything from code hygiene and testing to "
            "career growth, still as relevant today as when it first "
            "reshaped how developers think about their craft."
        ),
        "published_year": 2019,
        "total_copies": 10,
        "available_copies": 10,
        "shelf_location": "P-03",
        "cover_image": "https://covers.openlibrary.org/b/isbn/9780135957059-L.jpg",
        "is_premium": False,
    },

    {
        "title": "Code Complete",
        "author": "Steve McConnell",
        "isbn": "9780735619678",
        "publisher": "Microsoft Press",
        "genre": "Programming",
        "language": "English",
        "description": (
            "A comprehensive handbook of software construction practices, "
            "covering everything from variable naming and defensive "
            "programming to debugging and code reviews, distilled from "
            "decades of research into what actually makes code good."
        ),
        "published_year": 2004,
        "total_copies": 8,
        "available_copies": 8,
        "shelf_location": "P-04",
        "cover_image": "https://covers.openlibrary.org/b/isbn/9780735619678-L.jpg",
        "is_premium": False,
    },

    {
        "title": "Design Patterns",
        "author": "Erich Gamma",
        "isbn": "9780201633610",
        "publisher": "Addison Wesley",
        "genre": "Programming",
        "language": "English",
        "description": (
            "The classic 'Gang of Four' catalog of 23 reusable "
            "object-oriented design patterns, each explained with intent, "
            "structure, and real code examples that have shaped how "
            "software is designed for decades."
        ),
        "published_year": 1994,
        "total_copies": 10,
        "available_copies": 10,
        "shelf_location": "P-05",
        "cover_image": "https://covers.openlibrary.org/b/isbn/9780201633610-L.jpg",
        "is_premium": False,
    },

    {
        "title": "Atomic Habits",
        "author": "James Clear",
        "isbn": "9780735211292",
        "publisher": "Penguin",
        "genre": "Self Help",
        "language": "English",
        "description": (
            "A practical, science-backed guide to building good habits and "
            "breaking bad ones through small, incremental changes, arguing "
            "that tiny 1% improvements compound into remarkable results "
            "over time."
        ),
        "published_year": 2018,
        "total_copies": 20,
        "available_copies": 20,
        "shelf_location": "S-01",
        "cover_image": "https://covers.openlibrary.org/b/isbn/9780735211292-L.jpg",
        "is_premium": True,
    },

    {
        "title": "Deep Work",
        "author": "Cal Newport",
        "isbn": "9781455586691",
        "publisher": "Grand Central",
        "genre": "Self Help",
        "language": "English",
        "description": (
            "An argument for the value of focused, undistracted work in an "
            "increasingly noisy world, with concrete rules for cultivating "
            "deep concentration and producing better results in less time."
        ),
        "published_year": 2016,
        "total_copies": 15,
        "available_copies": 15,
        "shelf_location": "S-02",
        "cover_image": "https://covers.openlibrary.org/b/isbn/9781455586691-L.jpg",
        "is_premium": True,
    },

    {
        "title": "The Power of Habit",
        "author": "Charles Duhigg",
        "isbn": "9780812981605",
        "publisher": "Random House",
        "genre": "Self Help",
        "language": "English",
        "description": (
            "An exploration of the science behind why habits exist and how "
            "they can be changed, drawing on research and real-world case "
            "studies from companies, athletes, and individuals who "
            "transformed their lives by rewiring routine behavior."
        ),
        "published_year": 2012,
        "total_copies": 12,
        "available_copies": 12,
        "shelf_location": "S-03",
        "cover_image": "https://covers.openlibrary.org/b/isbn/9780812981605-L.jpg",
        "is_premium": False,
    },

    {
        "title": "Deep Learning",
        "author": "Ian Goodfellow",
        "isbn": "9780262035613",
        "publisher": "MIT Press",
        "genre": "AI",
        "language": "English",
        "description": (
            "The definitive textbook on deep learning, covering the "
            "mathematical foundations, core algorithms, and research "
            "frontiers of neural networks, written by three leading "
            "researchers in the field."
        ),
        "published_year": 2016,
        "total_copies": 10,
        "available_copies": 10,
        "shelf_location": "AI-01",
        "cover_image": "https://covers.openlibrary.org/b/isbn/9780262035613-L.jpg",
        "is_premium": True,
    },

    {
        "title": "Hands-On Machine Learning",
        "author": "Aurelien Geron",
        "isbn": "9781098125974",
        "publisher": "O'Reilly",
        "genre": "AI",
        "language": "English",
        "description": (
            "A hands-on introduction to machine learning using Scikit-Learn, "
            "Keras, and TensorFlow, walking through real projects that build "
            "intuition for how modern ML systems are actually built and "
            "deployed."
        ),
        "published_year": 2023,
        "total_copies": 10,
        "available_copies": 10,
        "shelf_location": "AI-02",
        "cover_image": "https://covers.openlibrary.org/b/isbn/9781098125974-L.jpg",
        "is_premium": True,
    },

    {
        "title": "Artificial Intelligence: A Modern Approach",
        "author": "Stuart Russell",
        "isbn": "9780134610993",
        "publisher": "Pearson",
        "genre": "AI",
        "language": "English",
        "description": (
            "The standard university textbook on artificial intelligence, "
            "covering search, knowledge representation, planning, learning, "
            "and the philosophical questions that surround building "
            "intelligent systems."
        ),
        "published_year": 2021,
        "total_copies": 8,
        "available_copies": 8,
        "shelf_location": "AI-03",
        "cover_image": "https://covers.openlibrary.org/b/isbn/9780134610993-L.jpg",
        "is_premium": False,
    },

    {
        "title": "Python for Data Analysis",
        "author": "Wes McKinney",
        "isbn": "9781098104030",
        "publisher": "O'Reilly",
        "genre": "Data Science",
        "language": "English",
        "description": (
            "A practical guide to data wrangling, cleaning, and analysis in "
            "Python using pandas, written by the creator of the library "
            "itself, with real datasets and workflows throughout."
        ),
        "published_year": 2022,
        "total_copies": 10,
        "available_copies": 10,
        "shelf_location": "DS-01",
        "cover_image": "https://covers.openlibrary.org/b/isbn/9781098104030-L.jpg",
        "is_premium": False,
    },

    {
        "title": "Black Hat Python",
        "author": "Justin Seitz",
        "isbn": "9781718501126",
        "publisher": "No Starch Press",
        "genre": "Cyber Security",
        "language": "English",
        "description": (
            "A look at the darker side of Python's capabilities, showing how "
            "to build network sniffers, manipulate packets, infect virtual "
            "machines, and automate common malware tasks, for ethical "
            "hacking and security research."
        ),
        "published_year": 2021,
        "total_copies": 10,
        "available_copies": 10,
        "shelf_location": "CS-01",
        "cover_image": "https://covers.openlibrary.org/b/isbn/9781718501126-L.jpg",
        "is_premium": True,
    },

    {
        "title": "Practical Malware Analysis",
        "author": "Michael Sikorski",
        "isbn": "9781593272906",
        "publisher": "No Starch Press",
        "genre": "Cyber Security",
        "language": "English",
        "description": (
            "A hands-on guide to dissecting malicious software, teaching the "
            "tools and techniques professional analysts use to safely "
            "investigate real-world malware in a lab environment."
        ),
        "published_year": 2012,
        "total_copies": 8,
        "available_copies": 8,
        "shelf_location": "CS-02",
        "cover_image": "https://covers.openlibrary.org/b/isbn/9781593272906-L.jpg",
        "is_premium": True,
    },

    {
        "title": "The Hobbit",
        "author": "J.R.R. Tolkien",
        "isbn": "9780547928227",
        "publisher": "HarperCollins",
        "genre": "Fantasy",
        "language": "English",
        "description": (
            "Bilbo Baggins, a comfort-loving hobbit, is swept into an "
            "unexpected adventure with a wizard and thirteen dwarves to "
            "reclaim a stolen treasure guarded by the dragon Smaug, in this "
            "beloved precursor to The Lord of the Rings."
        ),
        "published_year": 1937,
        "total_copies": 20,
        "available_copies": 20,
        "shelf_location": "F-01",
        "cover_image": "https://covers.openlibrary.org/b/isbn/9780547928227-L.jpg",
        "is_premium": False,
    },

    {
        "title": "Harry Potter and the Philosopher's Stone",
        "author": "J.K. Rowling",
        "isbn": "9780747532699",
        "publisher": "Bloomsbury",
        "genre": "Fantasy",
        "language": "English",
        "description": (
            "An orphaned boy discovers on his eleventh birthday that he is a "
            "wizard, and is whisked away to Hogwarts School of Witchcraft "
            "and Wizardry, where his true story begins."
        ),
        "published_year": 1997,
        "total_copies": 25,
        "available_copies": 25,
        "shelf_location": "F-02",
        "cover_image": "https://covers.openlibrary.org/b/isbn/9780747532699-L.jpg",
        "is_premium": True,
    },

    {
        "title": "1984",
        "author": "George Orwell",
        "isbn": "9780451524935",
        "publisher": "Signet",
        "genre": "Classic",
        "language": "English",
        "description": (
            "In a totalitarian future where the Party watches everyone's "
            "every move, Winston Smith begins a dangerous rebellion of "
            "independent thought, in one of the most influential dystopian "
            "novels ever written."
        ),
        "published_year": 1949,
        "total_copies": 15,
        "available_copies": 15,
        "shelf_location": "C-01",
        "cover_image": "https://covers.openlibrary.org/b/isbn/9780451524935-L.jpg",
        "is_premium": False,
    },

    {
        "title": "The Alchemist",
        "author": "Paulo Coelho",
        "isbn": "9780062315007",
        "publisher": "HarperOne",
        "genre": "Fiction",
        "language": "English",
        "description": (
            "A young Andalusian shepherd travels to the Egyptian desert in "
            "search of a treasure he saw in a recurring dream, discovering "
            "along the way that the real treasure was the journey and the "
            "wisdom gained from following one's Personal Legend."
        ),
        "published_year": 1988,
        "total_copies": 20,
        "available_copies": 20,
        "shelf_location": "F-03",
        "cover_image": "https://covers.openlibrary.org/b/isbn/9780062315007-L.jpg",
        "is_premium": False,
    },

    {
        "title": "Rich Dad Poor Dad",
        "author": "Robert Kiyosaki",
        "isbn": "9781612681139",
        "publisher": "Plata Publishing",
        "genre": "Business",
        "language": "English",
        "description": (
            "A personal finance classic contrasting the money lessons of two "
            "father figures, challenging conventional wisdom about work, "
            "saving, and building wealth through assets rather than a "
            "paycheck."
        ),
        "published_year": 1997,
        "total_copies": 15,
        "available_copies": 15,
        "shelf_location": "B-01",
        "cover_image": "https://covers.openlibrary.org/b/isbn/9781612681139-L.jpg",
        "is_premium": True,
    },

    {
        "title": "Zero to One",
        "author": "Peter Thiel",
        "isbn": "9780804139298",
        "publisher": "Crown",
        "genre": "Business",
        "language": "English",
        "description": (
            "Notes on startups, and how to build genuinely new things, "
            "arguing that true progress comes from going from zero to one - "
            "creating something new - rather than copying what already "
            "works."
        ),
        "published_year": 2014,
        "total_copies": 12,
        "available_copies": 12,
        "shelf_location": "B-02",
        "cover_image": "https://covers.openlibrary.org/b/isbn/9780804139298-L.jpg",
        "is_premium": True,
    },

]

for data in books:

    exists = db.query(Book).filter(Book.isbn == data["isbn"]).first()

    if not exists:

        # Genre/language are still authored above as plain names for
        # readability - resolved into the managed catalog tables here,
        # same as CSV import (app.services.book_service.bulk_import_books),
        # rather than passed straight into Book(), which no longer has
        # genre/language string columns.
        genre_name = data.pop("genre", None)
        language_name = data.pop("language", None)

        data["genre_id"] = _resolve_or_create_catalog_id(db, Genre, genre_name)
        data["language_id"] = _resolve_or_create_catalog_id(db, Language, language_name)

        db.add(Book(**data))

db.commit()

print(f"Added {len(books)} books successfully!")

db.close()
