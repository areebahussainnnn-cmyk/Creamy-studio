import { useCallback, useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import { supabase } from '../../lib/supabase.ts';
import { useStore } from '../../context/StoreContext.tsx';
import { formatRs } from '../../lib/pricing.ts';
import type { Category, Flavor, Product } from '../../types/index.ts';

export function AdminProductsPage() {
  const { refreshCatalog } = useStore();
  const [tab, setTab] = useState<'variants' | 'flavors' | 'categories'>('variants');
  const [products, setProducts] = useState<Product[]>([]);
  const [flavors, setFlavors] = useState<Flavor[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [newCatName, setNewCatName] = useState('');
  const [newFlavorName, setNewFlavorName] = useState('');
  const [newFlavorPrice, setNewFlavorPrice] = useState('500');
  const [newFlavorHex, setNewFlavorHex] = useState('#C99432');

  const loadAll = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const [pRes, fRes, cRes] = await Promise.all([
      supabase
        .from('products')
        .select('*, flavor:flavors (*), variants:product_variants (*, category:categories (*))')
        .order('name', { ascending: true }),
      supabase.from('flavors').select('*').order('display_order', { ascending: true }),
      supabase.from('categories').select('*').order('display_order', { ascending: true }),
    ]);

    setProducts((pRes.data || []) as Product[]);
    setFlavors((fRes.data || []) as Flavor[]);
    setCategories((cRes.data || []) as Category[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const updateVariant = async (
    variantId: string,
    patch: { price?: number; is_available?: boolean; unit_description?: string }
  ) => {
    if (!supabase) return;
    setNotice(null);
    setError(null);
    const { error: err } = await supabase
      .from('product_variants')
      .update(patch)
      .eq('id', variantId);
    if (err) {
      setError(err.message);
    } else {
      setNotice('Variant saved.');
      await loadAll();
      await refreshCatalog();
    }
  };

  const handleImageUpload = async (product: Product, file: File) => {
    if (!supabase) return;
    setNotice(null);
    setError(null);
    const ext = file.name.split('.').pop() || 'jpg';
    const filePath = `${product.slug}-${Date.now()}.${ext}`;
    const { error: uploadErr } = await supabase.storage
      .from('product-images')
      .upload(filePath, file, { upsert: true });
    if (uploadErr) {
      setError(uploadErr.message);
      return;
    }
    const { data: publicData } = supabase.storage
      .from('product-images')
      .getPublicUrl(filePath);
    const { error: updateErr } = await supabase
      .from('products')
      .update({ image_url: publicData.publicUrl })
      .eq('id', product.id);
    if (updateErr) {
      setError(updateErr.message);
    } else {
      setNotice(`Updated image for ${product.name}.`);
      await loadAll();
      await refreshCatalog();
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !newCatName.trim()) return;
    setError(null);
    const slug = newCatName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const { error: err } = await supabase.from('categories').insert({
      name: newCatName.trim(),
      slug,
      display_order: categories.length + 1,
    });
    if (err) setError(err.message);
    else {
      setNewCatName('');
      setNotice('Category created.');
      await loadAll();
      await refreshCatalog();
    }
  };

  const handleAddFlavor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !newFlavorName.trim()) return;
    setError(null);
    const name = newFlavorName.trim();
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const basePrice = Math.max(0, Number(newFlavorPrice) || 0);
    const { data: createdFlavor, error: fErr } = await supabase
      .from('flavors')
      .insert({
        name,
        slug,
        base_price: basePrice,
        accent_hex: newFlavorHex,
        display_order: flavors.length + 1,
      })
      .select('*')
      .single();
    if (fErr || !createdFlavor) {
      setError(fErr?.message || 'Could not add flavor.');
      return;
    }
    const { data: createdProduct } = await supabase
      .from('products')
      .insert({
        flavor_id: createdFlavor.id,
        name,
        slug,
        short_description: `Signature ${name} crafted by Creamy Studio.`,
        description: `Signature ${name} crafted by Creamy Studio.`,
      })
      .select('*')
      .single();
    if (createdProduct && categories.length > 0) {
      await supabase.from('product_variants').insert(
        categories.map((cat, idx) => ({
          product_id: createdProduct.id,
          category_id: cat.id,
          sku: `${slug.replace(/-/g, '_').toUpperCase()}_${cat.slug.toUpperCase()}`,
          label: cat.name,
          price: basePrice,
          display_order: idx + 1,
        }))
      );
    }
    setNewFlavorName('');
    setNotice('Flavor and default category variants created.');
    await loadAll();
    await refreshCatalog();
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#75472E]">Catalog management</p>
        <h1 className="font-display text-3xl font-bold text-[#2B1B14] mt-1">
          Products, Flavors & Categories
        </h1>
        <p className="text-sm text-[#2B1B14]/65 mt-1">
          Configure individual prices for Scoops, Tubs, and Cones per flavor.
        </p>
      </div>

      <div className="inline-flex p-1 rounded-lg bg-white border border-[#2B1B14]/10">
        {(
          [
            { id: 'variants', label: 'Product Variants & Prices' },
            { id: 'flavors', label: 'Flavors' },
            { id: 'categories', label: 'Categories' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 text-xs font-medium rounded-md cursor-pointer ${
              tab === item.id ? 'bg-[#75472E] text-[#FDFBF7]' : 'text-[#2B1B14]/70'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {notice && (
        <p className="text-xs text-[#166534] bg-[#D5D66B]/30 px-4 py-2.5 rounded-lg">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-[#991B1B] bg-[#F3A4B9]/25 px-4 py-2.5 rounded-lg">
          {error}
        </p>
      )}

      {loading ? (
        <div className="h-64 bg-white rounded-xl animate-pulse border border-[#2B1B14]/10" />
      ) : tab === 'variants' ? (
        <div className="space-y-5">
          {products.map((product) => (
            <section
              key={product.id}
              className="bg-white border border-[#2B1B14]/10 rounded-xl overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-[#2B1B14]/10 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#2B1B14]">
                    {product.name}
                  </h2>
                  <p className="text-xs text-[#75472E]">
                    Base price: {formatRs(product.flavor?.base_price || 0)}
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#2B1B14]/15 hover:bg-[#F7F2E9] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Upload Photo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImageUpload(product, file);
                    }}
                  />
                </label>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#2B1B14]/8 text-left text-xs text-[#2B1B14]/55">
                      <th className="px-6 py-2.5 font-medium">Category</th>
                      <th className="px-4 py-2.5 font-medium">SKU</th>
                      <th className="px-4 py-2.5 font-medium">Price (Rs.)</th>
                      <th className="px-4 py-2.5 font-medium">Available</th>
                      <th className="px-6 py-2.5 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2B1B14]/8">
                    {(product.variants || []).map((v) => (
                      <VariantRow key={v.id} variant={v} onSave={updateVariant} />
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      ) : tab === 'flavors' ? (
        <div className="space-y-6">
          <form
            onSubmit={handleAddFlavor}
            className="bg-white border border-[#2B1B14]/10 rounded-xl p-5 flex flex-wrap items-end gap-4"
          >
            <div className="flex-1 min-w-[180px]">
              <label className="block text-xs font-medium mb-1">Flavor name</label>
              <input
                required
                value={newFlavorName}
                onChange={(e) => setNewFlavorName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#2B1B14]/15"
              />
            </div>
            <div className="w-36">
              <label className="block text-xs font-medium mb-1">Base price (Rs.)</label>
              <input
                type="number"
                min={0}
                required
                value={newFlavorPrice}
                onChange={(e) => setNewFlavorPrice(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#2B1B14]/15 tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Color</label>
              <input
                type="color"
                value={newFlavorHex}
                onChange={(e) => setNewFlavorHex(e.target.value)}
                className="h-9 w-14 rounded border border-[#2B1B14]/15 cursor-pointer"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium rounded-lg bg-[#75472E] text-[#FDFBF7] cursor-pointer"
            >
              Add Flavor
            </button>
          </form>

          <div className="bg-white border border-[#2B1B14]/10 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#2B1B14]/10 text-left text-xs text-[#2B1B14]/55">
                  <th className="px-6 py-3 font-medium">Flavor</th>
                  <th className="px-4 py-3 font-medium">Slug</th>
                  <th className="px-4 py-3 font-medium text-right">Base Price</th>
                  <th className="px-6 py-3 font-medium text-right">Active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2B1B14]/8">
                {flavors.map((f) => (
                  <tr key={f.id}>
                    <td className="px-6 py-3 font-medium flex items-center gap-2.5">
                      <span
                        className="w-3 h-3 rounded-full border border-[#2B1B14]/15"
                        style={{ backgroundColor: f.accent_hex }}
                      />
                      {f.name}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#2B1B14]/60">{f.slug}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatRs(f.base_price)}
                    </td>
                    <td className="px-6 py-3 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          await supabase
                            ?.from('flavors')
                            .update({ is_active: !f.is_active })
                            .eq('id', f.id);
                          await loadAll();
                          await refreshCatalog();
                        }}
                        className="text-xs font-medium text-[#75472E] hover:underline cursor-pointer"
                      >
                        {f.is_active ? 'Active (Disable)' : 'Hidden (Enable)'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <form
            onSubmit={handleAddCategory}
            className="bg-white border border-[#2B1B14]/10 rounded-xl p-5 flex flex-wrap items-end gap-4"
          >
            <div className="flex-1 min-w-[200px]">
              <label className="block text-xs font-medium mb-1">Category name</label>
              <input
                required
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#2B1B14]/15"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium rounded-lg bg-[#75472E] text-[#FDFBF7] cursor-pointer"
            >
              Add Category
            </button>
          </form>

          <div className="bg-white border border-[#2B1B14]/10 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#2B1B14]/10 text-left text-xs text-[#2B1B14]/55">
                  <th className="px-6 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Slug</th>
                  <th className="px-6 py-3 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2B1B14]/8">
                {categories.map((c) => (
                  <tr key={c.id}>
                    <td className="px-6 py-3 font-medium">{c.name}</td>
                    <td className="px-4 py-3 text-xs text-[#2B1B14]/60">{c.slug}</td>
                    <td className="px-6 py-3 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          await supabase
                            ?.from('categories')
                            .update({ is_active: !c.is_active })
                            .eq('id', c.id);
                          await loadAll();
                          await refreshCatalog();
                        }}
                        className="text-xs font-medium text-[#75472E] hover:underline cursor-pointer"
                      >
                        {c.is_active ? 'Active (Disable)' : 'Hidden (Enable)'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function VariantRow({
  variant,
  onSave,
}: {
  variant: Product['variants'][number];
  onSave: (
    variantId: string,
    patch: { price?: number; is_available?: boolean }
  ) => Promise<void>;
}) {
  const [price, setPrice] = useState(String(variant.price));
  const [available, setAvailable] = useState(variant.is_available);

  return (
    <tr>
      <td className="px-6 py-3 font-medium">{variant.category?.name || variant.label}</td>
      <td className="px-4 py-3 text-xs text-[#2B1B14]/60">{variant.sku}</td>
      <td className="px-4 py-3">
        <input
          type="number"
          min={0}
          step="1"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          className="w-28 px-2.5 py-1.5 text-sm rounded-lg border border-[#2B1B14]/15 tabular-nums"
        />
      </td>
      <td className="px-4 py-3">
        <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={available}
            onChange={(e) => setAvailable(e.target.checked)}
          />
          {available ? 'In menu' : 'Hidden'}
        </label>
      </td>
      <td className="px-6 py-3 text-right">
        <button
          type="button"
          onClick={() =>
            onSave(variant.id, { price: Math.max(0, Number(price) || 0), is_available: available })
          }
          className="px-3.5 py-1.5 text-xs font-medium rounded-lg bg-[#75472E] text-[#FDFBF7] hover:bg-[#5E3824] cursor-pointer"
        >
          Save
        </button>
      </td>
    </tr>
  );
}
