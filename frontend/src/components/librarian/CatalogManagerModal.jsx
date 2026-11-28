import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, Pencil, Trash2, Archive, ArchiveRestore, Plus, Search } from "lucide-react";
import { toast } from "react-toastify";

// Generic Add/Edit/Deactivate/Reactivate/Delete manager for a catalog
// resource (Genre or Language - see services/catalogService.js, which
// is generic the same way). One component instead of two near-identical
// ones, since the two entities behave identically.
export default function CatalogManagerModal({ title, singularLabel, resource, onClose, onChange }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState("");
  const [editingItem, setEditingItem] = useState(null); // null | {} (adding) | {id, name} (editing)
  const [formName, setFormName] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(false);

    try {
      const data = await resource.list({
        include_inactive: true,
        search: search || undefined,
      });
      setItems(data);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const openAdd = () => {
    setEditingItem({});
    setFormName("");
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setFormName(item.name);
  };

  const closeForm = () => {
    setEditingItem(null);
    setFormName("");
  };

  const submitForm = async (e) => {
    e.preventDefault();

    if (!formName.trim()) {
      toast.error("Name cannot be empty.");
      return;
    }

    setSaving(true);

    try {
      if (editingItem?.id) {
        await resource.update(editingItem.id, formName);
        toast.success(`${singularLabel} updated.`);
      } else {
        await resource.create(formName);
        toast.success(`${singularLabel} added.`);
      }

      closeForm();
      await load();
      onChange?.();
    } catch (err) {
      toast.error(err.response?.data?.detail || `Unable to save ${singularLabel.toLowerCase()}.`);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item) => {
    try {
      if (item.is_active) {
        await resource.deactivate(item.id);
        toast.success(`"${item.name}" deactivated.`);
      } else {
        await resource.reactivate(item.id);
        toast.success(`"${item.name}" reactivated.`);
      }

      await load();
      onChange?.();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Unable to update status.");
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete "${item.name}"? This is only possible if no books use it.`)) {
      return;
    }

    try {
      await resource.remove(item.id);
      toast.success(`${singularLabel} deleted.`);
      await load();
      onChange?.();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Unable to delete.");
    }
  };

  return createPortal(
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">

        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
          <h2 className="text-xl font-bold text-slate-900">{title}</h2>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 transition"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-6 pt-4 shrink-0">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${title.toLowerCase()}...`}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-2">
          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 rounded-xl bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : error ? (
            <p className="text-center text-sm text-slate-500 py-6">
              Unable to load.{" "}
              <button onClick={load} className="text-indigo-600 font-semibold hover:underline">
                Try again
              </button>
            </p>
          ) : items.length === 0 ? (
            <p className="text-center text-sm text-slate-400 py-6">
              {search ? "No matches found." : "Nothing here yet - add the first one below."}
            </p>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-slate-100 hover:bg-slate-50 transition"
              >
                <div className="min-w-0 flex items-center gap-2">
                  <span className="font-medium text-slate-800 truncate">{item.name}</span>
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                      item.is_active
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {item.is_active ? "Active" : "Inactive"}
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => openEdit(item)}
                    title="Edit"
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-200 transition"
                  >
                    <Pencil size={14} />
                  </button>

                  <button
                    onClick={() => handleToggleActive(item)}
                    title={item.is_active ? "Deactivate" : "Reactivate"}
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-200 transition"
                  >
                    {item.is_active ? <Archive size={14} /> : <ArchiveRestore size={14} />}
                  </button>

                  <button
                    onClick={() => handleDelete(item)}
                    title="Delete"
                    className="p-2 rounded-lg text-red-500 hover:bg-red-50 transition"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="border-t border-slate-100 p-6 shrink-0">
          {editingItem ? (
            <form onSubmit={submitForm} className="flex items-center gap-3">
              <input
                autoFocus
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder={`${singularLabel} name`}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500"
              />

              <button
                type="button"
                onClick={closeForm}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium hover:bg-slate-50 transition"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save"}
              </button>
            </form>
          ) : (
            <button
              onClick={openAdd}
              className="
                w-full flex items-center justify-center gap-2 px-4 py-3
                rounded-xl border-2 border-dashed border-slate-300 text-slate-600 font-medium
                hover:border-indigo-400 hover:text-indigo-600 transition
              "
            >
              <Plus size={16} />
              Add {singularLabel}
            </button>
          )}
        </div>

      </div>
    </div>,
    document.body
  );
}
