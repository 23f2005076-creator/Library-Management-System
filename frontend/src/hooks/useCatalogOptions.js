import { useEffect, useState } from "react";

// Active-only {value, label} options for a genre/language <Select>,
// fetched fresh every time the calling component mounts - so opening
// Add Book right after adding a genre in the Manage Genres modal (a
// fresh mount, since these modals aren't kept alive in the background)
// already sees it, with no full page refresh needed.
export function useCatalogOptions(resource) {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(true);

  const reload = async () => {
    setLoading(true);

    try {
      const data = await resource.list({ include_inactive: false });
      setOptions(data.map((item) => ({ value: item.id, label: item.name })));
    } catch {
      setOptions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { options, loading, reload };
}
