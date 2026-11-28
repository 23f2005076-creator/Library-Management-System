function Avatar({ name }) {

  const initial = name?.trim()?.[0]?.toUpperCase() || "?";

  return (
    <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-sm font-semibold text-white shadow-sm">
      {initial}
    </div>
  );

}

export default Avatar;
