import BookCard from "./BookCard";

function BookGrid({ books }) {

  return (

    <div
      className="
        grid
        sm:grid-cols-2
        lg:grid-cols-3
        xl:grid-cols-4
        gap-8
      "
    >

      {books.map((book) => (

        <BookCard
          key={book.id}
          book={book}
        />

      ))}

    </div>

  );

}

export default BookGrid;