import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { STUDIO_IMAGE_PRESETS } from '../../data/catalog';
import { deleteProductDoc, sanitizeId, saveProduct, slugify } from '../../lib/firestoreStore';
import { uploadProductImage } from '../../lib/imageUpload';
import { Product, ProductVariant, StoreCollection } from '../../types/store';
import { StoreImage } from '../StoreImage';

interface ProductsManagerProps {
  products: Product[];
  collections: StoreCollection[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function ProductsManager({
  products,
  collections,
  loading,
  onRefresh,
  onToast,
}: ProductsManagerProps) {
  const [search, setSearch] = useState('');
  const [collectionFilter, setCollectionFilter] = useState('All');
  const [editing, setEditing] = useState<Product | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [showUrlOptions, setShowUrlOptions] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCol = collectionFilter === 'All' || p.collectionId === collectionFilter;
      const matchesQ =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.niche.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q);
      return matchesCol && matchesQ;
    });
  }, [products, search, collectionFilter]);

  const openCreate = () => {
    if (collections.length === 0) {
      onToast('Create at least one collection before adding a product.');
      return;
    }
    const defaultCol = collections[0];
    setIsNew(true);
    setError('');
    setUploadError('');
    setUploadProgress(0);
    setShowUrlOptions(false);
    setEditing({
      id: '',
      slug: '',
      collectionId: defaultCol.id,
      niche: defaultCol.name,
      title: '',
      tagline: '',
      description: '',
      priceUsd: 48,
      compareAtUsd: null,
      image: STUDIO_IMAGE_PRESETS[0].url,
      imageAlt: '',
      highlight: null,
      active: true,
      rating: 4.9,
      reviewCount: 0,
      variants: [
        { id: 'botanical-teal', name: 'Botanical Teal', hex: '#2F635E', stock: 15 },
      ],
      dimensions: '',
      materials: '',
      care: '',
      dispatchNote: 'Ships within 48 hours worldwide.',
    });
  };

  const openEdit = (p: Product) => {
    setIsNew(false);
    setError('');
    setUploadError('');
    setUploadProgress(0);
    setShowUrlOptions(false);
    setEditing({
      ...p,
      variants: p.variants.map((v) => ({ ...v })),
    });
  };

  const handleImageFile = async (file: File | undefined) => {
    if (!file || !editing) return;
    setUploadError('');
    setError('');
    setUploadingImage(true);
    setUploadProgress(5);
    try {
      const key = editing.slug || editing.title || editing.id || 'product';
      const url = await uploadProductImage(file, key, (pct) => setUploadProgress(pct));
      setEditing((prev) =>
        prev
          ? {
              ...prev,
              image: url,
              imageAlt: prev.imageAlt.trim() ? prev.imageAlt : prev.title.trim(),
            }
          : prev
      );
      onToast('Photo uploaded');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload photo.');
    } finally {
      setUploadingImage(false);
      setUploadProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (cameraInputRef.current) cameraInputRef.current.value = '';
    }
  };

  const handleDropImage = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleImageFile(file);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.title.trim()) {
      setError('Product title is required.');
      return;
    }
    if (!editing.tagline.trim() || !editing.description.trim()) {
      setError('Add a short tagline and description.');
      return;
    }
    if (!editing.image.trim()) {
      setError('Provide a product image URL or choose a studio preset.');
      return;
    }
    if (editing.variants.length === 0 || editing.variants.some((v) => !v.name.trim())) {
      setError('Include at least one finish variant with a name.');
      return;
    }
    const chosenCol = collections.find((c) => c.id === editing.collectionId);
    if (!chosenCol) {
      setError('Select a valid collection.');
      return;
    }

    const cleanSlug = slugify(editing.slug || editing.title) || `item-${Date.now()}`;
    setSaving(true);
    setError('');
    try {
      await saveProduct({
        ...editing,
        id: isNew ? cleanSlug : editing.id,
        slug: cleanSlug,
        collectionId: chosenCol.id,
        niche: chosenCol.name,
        variants: editing.variants.map((v, idx) => ({
          ...v,
          id: sanitizeId(v.id || v.name) || `var-${idx + 1}`,
        })),
      });
      await onRefresh();
      onToast(isNew ? `Added ${editing.title}` : `Saved ${editing.title}`);
      setEditing(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (p: Product) => {
    try {
      await saveProduct({ ...p, active: !p.active });
      await onRefresh();
      onToast(`${p.title} set to ${!p.active ? 'Active' : 'Draft'}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not update product.');
    }
  };

  const handleDelete = async (p: Product) => {
    try {
      await deleteProductDoc(p.id);
      await onRefresh();
      onToast(`Deleted ${p.title}`);
      setConfirmDeleteId(null);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not delete product.');
    }
  };

  const updateVariant = (idx: number, patch: Partial<ProductVariant>) => {
    if (!editing) return;
    const next = editing.variants.map((v, i) => (i === idx ? { ...v, ...patch } : v));
    setEditing({ ...editing, variants: next });
  };

  const addVariant = () => {
    if (!editing || editing.variants.length >= 12) return;
    setEditing({
      ...editing,
      variants: [
        ...editing.variants,
        { id: `finish-${Date.now()}`, name: 'New Finish', hex: '#6A5F59', stock: 10 },
      ],
    });
  };

  const removeVariant = (idx: number) => {
    if (!editing || editing.variants.length <= 1) return;
    setEditing({
      ...editing,
      variants: editing.variants.filter((_, i) => i !== idx),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-medium text-espresso">Products</h2>
          <p className="text-sm text-espresso-muted mt-0.5">
            Manage pricing, imagery, finish swatches, and stock levels synced live to your storefront.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-teal-brand text-white text-sm font-medium hover:bg-teal-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Product
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-espresso-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-surface border border-line rounded-md text-espresso placeholder:text-espresso-subtle"
          />
        </div>

        <select
          value={collectionFilter}
          onChange={(e) => setCollectionFilter(e.target.value)}
          aria-label="Filter products by collection"
          className="px-3 py-2 text-sm bg-surface border border-line rounded-md text-espresso cursor-pointer"
        >
          <option value="All">All collections</option>
          {collections.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Products Table */}
      <div className="bg-surface border border-line rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 bg-pearl-deep rounded animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-2">
            <p className="font-display text-lg text-espresso">No products found</p>
            <p className="text-sm text-espresso-muted">
              {products.length === 0
                ? 'Import the starter catalog above or add your first product.'
                : 'Try adjusting your search or collection filter.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-line bg-pearl/70 text-xs text-espresso-muted">
                  <th className="py-3 px-4 font-medium">Product</th>
                  <th className="py-3 px-4 font-medium">Collection</th>
                  <th className="py-3 px-4 font-medium text-right">Price (USD)</th>
                  <th className="py-3 px-4 font-medium text-right">Stock</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-sm">
                {filtered.map((p) => {
                  const totalStock = p.variants.reduce((sum, v) => sum + v.stock, 0);
                  const lowStock = totalStock <= 10;
                  const confirming = confirmDeleteId === p.id;

                  return (
                    <tr key={p.id} className="hover:bg-pearl/50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-9 rounded overflow-hidden bg-pearl-deep shrink-0">
                            <StoreImage
                              src={p.image}
                              alt={p.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="font-medium text-espresso truncate max-w-[240px]">
                              {p.title}
                            </div>
                            <div className="text-xs text-espresso-subtle truncate">
                              {p.variants.length} {p.variants.length === 1 ? 'finish' : 'finishes'}
                              {p.highlight ? ` · ${p.highlight}` : ''}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-espresso-muted">{p.niche}</td>
                      <td className="py-3 px-4 text-right tabular-nums font-medium text-espresso">
                        ${p.priceUsd.toFixed(2)}
                      </td>
                      <td className={`py-3 px-4 text-right tabular-nums font-medium ${lowStock ? 'text-[#B45309]' : 'text-espresso'}`}>
                        {totalStock}{lowStock ? ' (Low)' : ''}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(p)}
                          className={`inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer ${
                            p.active ? 'text-teal-brand' : 'text-espresso-subtle'
                          }`}
                        >
                          {p.active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          {p.active ? 'Active' : 'Draft'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {confirming ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleDelete(p)}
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
                              onClick={() => openEdit(p)}
                              aria-label={`Edit ${p.title}`}
                              className="p-1.5 text-espresso-muted hover:text-espresso cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(p.id)}
                              aria-label={`Delete ${p.title}`}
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

      {/* Add / Edit Product Slide-over */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-espresso/40 backdrop-blur-[2px] animate-fade-in"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-surface h-full flex flex-col border-l border-line shadow-2xl animate-slide-in-right"
          >
            <div className="px-6 py-4 border-b border-line flex items-center justify-between">
              <h3 className="font-display text-xl font-medium text-espresso">
                {isNew ? 'Add Product' : 'Edit Product'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close product editor"
                className="p-2 text-espresso-muted hover:text-espresso cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-espresso-muted mb-1">Product title *</label>
                  <input
                    type="text"
                    value={editing.title}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        title: e.target.value,
                        slug: isNew ? slugify(e.target.value) : editing.slug,
                      })
                    }
                    placeholder="Sora Linen Throw Blanket"
                    className="w-full px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso"
                  />
                </div>

                <div>
                  <label className="block text-xs text-espresso-muted mb-1">Collection *</label>
                  <select
                    value={editing.collectionId}
                    onChange={(e) => {
                      const col = collections.find((c) => c.id === e.target.value);
                      setEditing({
                        ...editing,
                        collectionId: e.target.value,
                        niche: col?.name ?? editing.niche,
                      });
                    }}
                    className="w-full px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso cursor-pointer"
                  >
                    {collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-espresso-muted mb-1">Slug *</label>
                  <input
                    type="text"
                    value={editing.slug}
                    onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                    className="w-full px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs text-espresso-muted mb-1">Price (USD) *</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={editing.priceUsd}
                    onChange={(e) =>
                      setEditing({ ...editing, priceUsd: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs text-espresso-muted mb-1">Compare-at Price (optional)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={editing.compareAtUsd ?? ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        compareAtUsd: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    placeholder="Optional"
                    className="w-full px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs text-espresso-muted mb-1">Highlight Label</label>
                  <select
                    value={editing.highlight ?? ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        highlight:
                          e.target.value === 'Bestseller' || e.target.value === 'New'
                            ? e.target.value
                            : null,
                      })
                    }
                    className="w-full px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso cursor-pointer"
                  >
                    <option value="">None</option>
                    <option value="Bestseller">Bestseller</option>
                    <option value="New">New</option>
                  </select>
                </div>

                <div className="flex items-end pb-1">
                  <label className="inline-flex items-center gap-2 text-sm text-espresso cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editing.active}
                      onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                      className="accent-teal-brand"
                    />
                    <span>Active on storefront</span>
                  </label>
                </div>
              </div>

              {/* Device / Mobile Gallery Upload + URL Fallback */}
              <div className="space-y-3 pt-2 border-t border-line">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-medium text-espresso">Product Photo *</label>
                  <button
                    type="button"
                    onClick={() => setShowUrlOptions((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] text-espresso-muted hover:text-espresso cursor-pointer"
                  >
                    <span>Or use URL / preset</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${showUrlOptions ? 'rotate-180' : ''}`}
                    />
                  </button>
                </div>

                {/* Hidden File Inputs */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    void handleImageFile(e.target.files?.[0]);
                  }}
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    void handleImageFile(e.target.files?.[0]);
                  }}
                />

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={handleDropImage}
                  className={`rounded-lg border border-dashed p-3.5 sm:p-4 transition-colors ${
                    dragActive
                      ? 'border-teal-brand bg-teal-wash/40'
                      : 'border-line bg-pearl/60'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center">
                    <div className="w-full sm:w-28 aspect-[4/3] rounded-md overflow-hidden bg-pearl-deep shrink-0 border border-line relative">
                      {editing.image ? (
                        <StoreImage
                          src={editing.image}
                          alt={editing.title || 'Product preview'}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-espresso-subtle">
                          <ImagePlus className="w-6 h-6" />
                        </div>
                      )}
                      {uploadingImage && (
                        <div className="absolute inset-0 bg-espresso/55 flex flex-col items-center justify-center text-white text-[11px] font-medium gap-1">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span className="tabular-nums">{uploadProgress}%</span>
                        </div>
                      )}
                    </div>

                    <div className="flex-1 space-y-2.5">
                      <p className="text-xs text-espresso-muted leading-relaxed">
                        Choose a photo from your phone gallery or computer—or drag and drop it here. Photos are automatically resized for fast loading.
                      </p>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={uploadingImage}
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-teal-brand text-white text-xs font-medium hover:bg-teal-hover disabled:opacity-60 transition-colors cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>{uploadingImage ? 'Uploading...' : 'Upload Photo'}</span>
                        </button>

                        <button
                          type="button"
                          disabled={uploadingImage}
                          onClick={() => cameraInputRef.current?.click()}
                          className="md:hidden inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-line bg-surface text-espresso text-xs font-medium hover:bg-pearl disabled:opacity-60 transition-colors cursor-pointer"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span>Take Photo</span>
                        </button>
                      </div>

                      {uploadingImage && (
                        <div className="w-full h-1.5 bg-pearl-deep rounded-full overflow-hidden">
                          <div
                            className="h-full bg-teal-brand transition-all duration-200"
                            style={{ width: `${uploadProgress}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {uploadError && (
                  <p className="text-xs text-[#9B3B2E] bg-[#FDF2F0] border border-[#F2CFC9] rounded-md p-2.5 leading-relaxed">
                    {uploadError}
                  </p>
                )}

                {showUrlOptions && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <input
                      type="text"
                      value={editing.image}
                      onChange={(e) => setEditing({ ...editing, image: e.target.value })}
                      placeholder="https://... image URL"
                      className="w-full px-3 py-2 text-xs bg-pearl border border-line rounded-md text-espresso"
                    />
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) setEditing({ ...editing, image: e.target.value });
                      }}
                      className="w-full px-3 py-2 text-xs bg-surface border border-line rounded-md text-espresso-muted cursor-pointer"
                    >
                      <option value="">Pick a built-in studio photo...</option>
                      {STUDIO_IMAGE_PRESETS.map((preset) => (
                        <option key={preset.url} value={preset.url}>
                          {preset.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Copy & Specs */}
              <div className="space-y-3 pt-2 border-t border-line">
                <div>
                  <label className="block text-xs text-espresso-muted mb-1">Short tagline *</label>
                  <input
                    type="text"
                    value={editing.tagline}
                    onChange={(e) => setEditing({ ...editing, tagline: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso"
                  />
                </div>
                <div>
                  <label className="block text-xs text-espresso-muted mb-1">Full description *</label>
                  <textarea
                    rows={3}
                    value={editing.description}
                    onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-espresso-muted mb-1">Dimensions</label>
                    <input
                      type="text"
                      value={editing.dimensions}
                      onChange={(e) => setEditing({ ...editing, dimensions: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-pearl border border-line rounded-md text-espresso"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-espresso-muted mb-1">Materials</label>
                    <input
                      type="text"
                      value={editing.materials}
                      onChange={(e) => setEditing({ ...editing, materials: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-pearl border border-line rounded-md text-espresso"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-espresso-muted mb-1">Care</label>
                    <input
                      type="text"
                      value={editing.care}
                      onChange={(e) => setEditing({ ...editing, care: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-pearl border border-line rounded-md text-espresso"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-espresso-muted mb-1">Dispatch note</label>
                    <input
                      type="text"
                      value={editing.dispatchNote}
                      onChange={(e) => setEditing({ ...editing, dispatchNote: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-pearl border border-line rounded-md text-espresso"
                    />
                  </div>
                </div>
              </div>

              {/* Variants Editor */}
              <div className="space-y-3 pt-2 border-t border-line">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-espresso">
                    Finish Variants ({editing.variants.length}/12)
                  </label>
                  <button
                    type="button"
                    onClick={addVariant}
                    className="text-xs font-medium text-teal-brand hover:underline cursor-pointer"
                  >
                    + Add Finish
                  </button>
                </div>

                <div className="space-y-2">
                  {editing.variants.map((v, idx) => (
                    <div
                      key={`${v.id}-${idx}`}
                      className="flex items-center gap-2 bg-pearl border border-line rounded-md p-2"
                    >
                      <input
                        type="color"
                        value={/^#[0-9a-fA-F]{6}$/.test(v.hex) ? v.hex : '#2F635E'}
                        onChange={(e) => updateVariant(idx, { hex: e.target.value })}
                        aria-label="Swatch color"
                        className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent shrink-0"
                      />
                      <input
                        type="text"
                        value={v.name}
                        onChange={(e) => updateVariant(idx, { name: e.target.value })}
                        placeholder="Finish name"
                        className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-surface border border-line rounded text-espresso"
                      />
                      <input
                        type="number"
                        min={0}
                        max={100000}
                        value={v.stock}
                        onChange={(e) => updateVariant(idx, { stock: Number(e.target.value) || 0 })}
                        aria-label="Stock count"
                        placeholder="Stock"
                        className="w-20 px-2.5 py-1.5 text-xs bg-surface border border-line rounded text-espresso tabular-nums"
                      />
                      {editing.variants.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeVariant(idx)}
                          aria-label="Remove variant"
                          className="p-1.5 text-espresso-subtle hover:text-[#9B3B2E] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {error && (
                <p className="text-xs text-[#9B3B2E] bg-[#FDF2F0] border border-[#F2CFC9] rounded-md p-3">
                  {error}
                </p>
              )}
            </div>

            <div className="px-6 py-4 border-t border-line bg-pearl/70 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-md border border-line text-sm text-espresso hover:bg-surface cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploadingImage}
                className="px-6 py-2 rounded-md bg-teal-brand text-white text-sm font-medium hover:bg-teal-hover disabled:opacity-60 cursor-pointer"
              >
                {uploadingImage ? 'Uploading photo...' : saving ? 'Saving...' : 'Save Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
