import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Plus } from 'lucide-react';
import type { Product } from '../types/index.ts';
import { formatRs } from '../lib/pricing.ts';
import { useCart } from '../context/CartContext.tsx';
import { ProductImage } from './ProductImage.tsx';

interface ProductCardProps {
  product: Product;
  activeCategorySlug?: string;
}

export function ProductCard({ product, activeCategorySlug }: ProductCardProps) {
  const { addItem } = useCart();
  const [justAdded, setJustAdded] = useState(false);

  const preferredVariant =
    (activeCategorySlug && activeCategorySlug !== 'all'
      ? product.variants.find(
          (v) => v.category?.slug === activeCategorySlug && v.is_available
        )
      : null) ||
    product.variants.find((v) => v.is_available) ||
    product.variants[0];

  const minPrice =
    product.variants.length > 0
      ? Math.min(...product.variants.map((v) => Number(v.price)))
      : Number(product.flavor?.base_price || 0);
  const maxPrice =
    product.variants.length > 0
      ? Math.max(...product.variants.map((v) => Number(v.price)))
      : minPrice;

  const displayPrice =
    activeCategorySlug && activeCategorySlug !== 'all' && preferredVariant
      ? formatRs(preferredVariant.price)
      : minPrice === maxPrice
      ? formatRs(minPrice)
      : `From ${formatRs(minPrice)}`;

  const categorySummary = product.variants
    .filter((v) => v.is_available && v.category)
    .map((v) => v.category!.name)
    .join(' · ');

  const handleQuickAdd = () => {
    if (!preferredVariant) return;
    addItem({
      variantId: preferredVariant.id,
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      flavorName: product.flavor?.name || product.name,
      categoryName: preferredVariant.category?.name || preferredVariant.label,
      sku: preferredVariant.sku,
      unitPrice: Number(preferredVariant.price),
      imageUrl: product.image_url,
      accentHex: product.flavor?.accent_hex || '#C99432',
    });
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <article className="group flex flex-col h-full bg-white border border-[#2B1B14]/10 rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_-14px_rgba(43,27,20,0.18)]">
      <Link to={`/product/${product.slug}`} className="block overflow-hidden">
        <ProductImage
          src={product.image_url}
          alt={product.name}
          accentHex={product.flavor?.accent_hex}
          aspectClass="aspect-[4/3]"
        />
      </Link>

      <div className="flex flex-col flex-1 p-5 gap-3">
        <div className="flex items-center justify-between gap-2 text-xs text-[#75472E]/80">
          <span className="truncate">{categorySummary || 'Ice Cream'}</span>
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0 border border-[#2B1B14]/10"
            style={{ backgroundColor: product.flavor?.accent_hex || '#C99432' }}
            aria-hidden="true"
          />
        </div>

        <Link to={`/product/${product.slug}`} className="block">
          <h3 className="font-display text-xl font-semibold text-[#2B1B14] group-hover:text-[#75472E] transition-colors">
            {product.name}
          </h3>
        </Link>

        <p className="text-sm text-[#2B1B14]/70 leading-relaxed line-clamp-2 flex-1">
          {product.short_description}
        </p>

        <div className="pt-3 mt-1 border-t border-[#2B1B14]/8 flex items-center justify-between gap-3">
          <span className="text-[15px] font-semibold text-[#2B1B14] tabular-nums whitespace-nowrap">
            {displayPrice}
          </span>
          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={!preferredVariant}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#75472E] text-[#FDFBF7] hover:bg-[#5E3824] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5" />
                Added
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                Add {preferredVariant?.category?.name || ''}
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
