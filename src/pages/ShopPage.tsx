import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { formatRs } from '../lib/pricing.ts';

export function ShopPage() {
  const { products, categories, settings, loading } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc'>('featured');

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((product) => {
      const matchesCategory =
        selectedCategory === 'all' ||
        product.variants.some(
          (v) => v.category?.slug === selectedCategory && v.is_available
        );
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        product.name.toLowerCase().includes(q) ||
        product.short_description.toLowerCase().includes(q) ||
        (product.flavor?.tasting_notes || '').toLowerCase().includes(q)
      );
    });

    const getRelevantPrice = (p: (typeof products)[number]) => {
      if (selectedCategory !== 'all') {
        const match = p.variants.find((v) => v.category?.slug === selectedCategory);
        if (match) return Number(match.price);
      }
      return Math.min(...p.variants.map((v) => Number(v.price)));
    };

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => getRelevantPrice(a) - getRelevantPrice(b));
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => getRelevantPrice(b) - getRelevantPrice(a));
    }
    return list;
  }, [products, searchQuery, selectedCategory, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#2B1B14]/10">
        <div>
          <p className="text-sm font-medium text-[#75472E]">Creamy Studio Menu</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#2B1B14] mt-1">
            Shop Ice Cream
          </h1>
          <p className="text-sm text-[#2B1B14]/65 mt-2">
            {Math.round(settings.discount_rate * 100)}% off on subtotals strictly over{' '}
            {formatRs(settings.discount_threshold)} · Delivery min{' '}
            {formatRs(settings.min_delivery_subtotal)} · Pickup always open.
          </p>
        </div>
      </div>

      {/* Interactive Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 py-6">
        <div
          className="inline-flex items-center p-1 rounded-lg bg-[#F7F2E9] border border-[#2B1B14]/8 overflow-x-auto max-w-full"
          role="tablist"
          aria-label="Filter by category"
        >
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-4 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-white text-[#2B1B14] shadow-sm'
                : 'text-[#2B1B14]/65 hover:text-[#2B1B14]'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`px-4 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedCategory === cat.slug
                  ? 'bg-white text-[#2B1B14] shadow-sm'
                  : 'text-[#2B1B14]/65 hover:text-[#2B1B14]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#2B1B14]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search flavors..."
              aria-label="Search flavors"
              className="w-full sm:w-64 pl-10 pr-4 py-2.5 text-sm bg-white border border-[#2B1B14]/15 rounded-lg text-[#2B1B14] placeholder:text-[#2B1B14]/40 focus:border-[#75472E] focus:outline-none"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'featured' | 'price_asc' | 'price_desc')
            }
            aria-label="Sort products"
            className="px-3.5 py-2.5 text-sm bg-white border border-[#2B1B14]/15 rounded-lg text-[#2B1B14] focus:border-[#75472E] focus:outline-none cursor-pointer"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {[1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              className="h-96 rounded-xl bg-[#F7F2E9] animate-pulse border border-[#2B1B14]/8"
            />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="py-20 text-center border border-dashed border-[#2B1B14]/20 rounded-xl bg-[#F7F2E9]/50">
          <p className="font-display text-xl text-[#2B1B14]">No flavors match your search</p>
          <p className="text-sm text-[#2B1B14]/65 mt-1">
            Try clearing your search or choosing another category.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('all');
            }}
            className="mt-5 px-5 py-2.5 text-sm font-medium rounded-lg bg-[#75472E] text-[#FDFBF7] hover:bg-[#5E3824] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              activeCategorySlug={selectedCategory}
            />
          ))}
        </div>
      )}
    </div>
  );
}
