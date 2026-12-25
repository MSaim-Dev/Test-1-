import React, { useState } from 'react';
import { Eye, EyeOff, Pencil, Plus, Trash2, X } from 'lucide-react';
import { deleteCollectionDoc, saveCollection, slugify } from '../../lib/firestoreStore';
import { Product, StoreCollection } from '../../types/store';

interface CollectionsManagerProps {
  collections: StoreCollection[];
  products: Product[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function CollectionsManager({
  collections,
  products,
  loading,
  onRefresh,
  onToast,
}: CollectionsManagerProps) {
  const [editing, setEditing] = useState<StoreCollection | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openCreate = () => {
    setIsNew(true);
    setError('');
    setEditing({
      id: '',
      name: '',
      slug: '',
      description: '',
      sortOrder: collections.length,
      visible: true,
    });
  };

  const openEdit = (col: StoreCollection) => {
    setIsNew(false);
    setError('');
    setEditing({ ...col });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.name.trim()) {
      setError('Collection name is required.');
      return;
    }
    const cleanSlug = slugify(editing.slug || editing.name);
    if (!cleanSlug) {
      setError('Provide a valid URL slug.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await saveCollection({
        ...editing,
        id: isNew ? cleanSlug : editing.id,
        slug: cleanSlug,
      });
      await onRefresh();
      onToast(isNew ? `Created ${editing.name}` : `Updated ${editing.name}`);
      setEditing(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save collection.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisible = async (col: StoreCollection) => {
    try {
      await saveCollection({ ...col, visible: !col.visible });
      await onRefresh();
      onToast(`${col.name} is now ${!col.visible ? 'visible' : 'hidden'} on storefront`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleDelete = async (col: StoreCollection) => {
    const count = products.filter((p) => p.collectionId === col.id).length;
    if (count > 0) {
      onToast(`Move or delete ${count} product(s) inside ${col.name} first.`);
      setConfirmDeleteId(null);
      return;
    }
    try {
      await deleteCollectionDoc(col.id);
      await onRefresh();
      onToast(`Deleted ${col.name}`);
      setConfirmDeleteId(null);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-medium text-espresso">Collections</h2>
          <p className="text-sm text-espresso-muted mt-0.5">
            Organize storefront filter tabs and navigation niches.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-teal-brand text-white text-sm font-medium hover:bg-teal-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Collection
        </button>
      </div>

      <div className="bg-surface border border-line rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-11 bg-pearl-deep rounded animate-pulse" />
            ))}
          </div>
        ) : collections.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-3">
            <p className="font-display text-lg text-espresso">No collections yet</p>
            <p className="text-sm text-espresso-muted">
              Create your first collection or use the starter catalog import banner above.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-line bg-pearl/70 text-xs text-espresso-muted">
                  <th className="py-3 px-4 font-medium">Order</th>
                  <th className="py-3 px-4 font-medium">Name</th>
                  <th className="py-3 px-4 font-medium">Slug</th>
                  <th className="py-3 px-4 font-medium">Products</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-sm">
                {collections.map((col) => {
                  const count = products.filter((p) => p.collectionId === col.id).length;
                  const confirming = confirmDeleteId === col.id;
                  return (
                    <tr key={col.id} className="hover:bg-pearl/50 transition-colors">
                      <td className="py-3 px-4 tabular-nums text-espresso-muted w-16">
                        {col.sortOrder}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-espresso">{col.name}</div>
                        {col.description && (
                          <div className="text-xs text-espresso-muted truncate max-w-xs mt-0.5">
                            {col.description}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-espresso-muted">
                        {col.slug}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-espresso">{count}</td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleVisible(col)}
                          className={`inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer ${
                            col.visible ? 'text-teal-brand' : 'text-espresso-subtle'
                          }`}
                        >
                          {col.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          {col.visible ? 'Visible' : 'Hidden'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {confirming ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleDelete(col)}
                              className="text-xs font-medium text-[#9B3B2E] hover:underline cursor-pointer"
                            >
                              Confirm delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-xs text-espresso-muted hover:text-espresso cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEdit(col)}
                              aria-label={`Edit ${col.name}`}
                              className="p-1.5 text-espresso-muted hover:text-espresso cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(col.id)}
                              aria-label={`Delete ${col.name}`}
                              className="p-1.5 text-espresso-muted hover:text-[#9B3B2E] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Collection Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-espresso/40 backdrop-blur-[2px] animate-fade-in"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-surface border border-line rounded-lg p-6 space-y-4 shadow-xl animate-lift-in"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-medium text-espresso">
                {isNew ? 'New Collection' : 'Edit Collection'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close modal"
                className="p-1 text-espresso-muted hover:text-espresso cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs text-espresso-muted mb-1">Name *</label>
              <input
                type="text"
                value={editing.name}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    name: e.target.value,
                    slug: isNew ? slugify(e.target.value) : editing.slug,
                  })
                }
                placeholder="Bath & Linen"
                className="w-full px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-espresso-muted mb-1">Slug *</label>
                <input
                  type="text"
                  value={editing.slug}
                  onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                  placeholder="bath-linen"
                  className="w-full px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-espresso-muted mb-1">Sort Order</label>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={editing.sortOrder}
                  onChange={(e) =>
                    setEditing({ ...editing, sortOrder: Number(e.target.value) || 0 })
                  }
                  className="w-full px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-espresso-muted mb-1">Description</label>
              <textarea
                rows={2}
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                placeholder="Short summary of what belongs here."
                className="w-full px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso resize-none"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-espresso cursor-pointer">
              <input
                type="checkbox"
                checked={editing.visible}
                onChange={(e) => setEditing({ ...editing, visible: e.target.checked })}
                className="accent-teal-brand"
              />
              <span>Visible on storefront navigation &amp; filter tabs</span>
            </label>

            {error && (
              <p className="text-xs text-[#9B3B2E] bg-[#FDF2F0] border border-[#F2CFC9] rounded-md p-2.5">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-md border border-line text-sm text-espresso hover:bg-pearl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-md bg-teal-brand text-white text-sm font-medium hover:bg-teal-hover disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Collection'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
