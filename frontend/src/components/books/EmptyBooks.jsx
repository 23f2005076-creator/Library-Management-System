import { BookX } from "lucide-react";

function EmptyBooks() {

  return (

    <div className="text-center py-24">

      <BookX
        size={90}
        className="mx-auto text-slate-300"
      />

      <h2 className="text-3xl font-bold mt-6">

        No Books Found

      </h2>

      <p className="text-slate-500 mt-3">

        Try changing your search filters.

      </p>

    </div>

  );

}

export default EmptyBooks;