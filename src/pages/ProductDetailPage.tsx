import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Minus, Plus } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { formatRs } from '../lib/pricing.ts';
import { ProductImage } from '../components/ProductImage.tsx';
import { ProductCard } from '../components/ProductCard.tsx';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { products, settings, loading } = useStore();
  const { addItem } = useCart();

  const product = products.find((p) => p.slug === slug);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (product && product.variants.length > 0) {
      const firstAvailable =
        product.variants.find((v) => v.is_available) || product.variants[0];
      setSelectedVariantId(firstAvailable.id);
      setQuantity(1);
    }
  }, [product?.id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="h-[460px] rounded-2xl bg-[#F7F2E9] animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-[#2B1B14]">
          Flavor not found
        </h1>
        <p className="text-sm text-[#2B1B14]/65">
          This ice cream product could not be located in our catalog.
        </p>
        <Link
          to="/shop"
          className="inline-block px-5 py-2.5 text-sm font-medium rounded-lg bg-[#75472E] text-[#FDFBF7]"
        >
          Back to Shop
        </Link>
      </div>
    );
  }

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const otherProducts = products.filter((p) => p.id !== product.id).slice(0, 3);

  const handleAdd = () => {
    if (!selectedVariant) return;
    addItem(
      {
        variantId: selectedVariant.id,
        productId: product.id,
        productSlug: product.slug,
        productName: product.name,
        flavorName: product.flavor?.name || product.name,
        categoryName: selectedVariant.category?.name || selectedVariant.label,
        sku: selectedVariant.sku,
        unitPrice: Number(selectedVariant.price),
        imageUrl: product.image_url,
        accentHex: product.flavor?.accent_hex || '#C99432',
      },
      quantity
    );
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to="/shop"
        className="inline-flex items-center gap-2 text-sm text-[#75472E] hover:text-[#2B1B14] mb-8"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Shop
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left: Sticky image gallery */}
        <div className="lg:col-span-7 lg:sticky lg:top-24">
          <div className="rounded-2xl overflow-hidden border border-[#2B1B14]/10 bg-white">
            <ProductImage
              src={product.image_url}
              alt={product.name}
              accentHex={product.flavor?.accent_hex}
              aspectClass="aspect-[4/3]"
            />
          </div>
        </div>

        {/* Right: Contiguous purchase module */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs text-[#75472E]">
              <span
                className="w-2.5 h-2.5 rounded-full border border-[#2B1B14]/15"
                style={{ backgroundColor: product.flavor?.accent_hex || '#C99432' }}
                aria-hidden="true"
              />
              <span>{product.flavor?.tasting_notes || 'Signature flavor'}</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#2B1B14]">
              {product.name}
            </h1>
            <p className="text-2xl font-semibold text-[#2B1B14] tabular-nums">
              {selectedVariant ? formatRs(selectedVariant.price) : formatRs(product.flavor?.base_price || 0)}
            </p>
            <p className="text-sm text-[#2B1B14]/75 leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Category / Variant selector */}
          <div className="space-y-3 pt-4 border-t border-[#2B1B14]/10">
            <p className="text-sm font-medium text-[#2B1B14]">Choose format</p>
            <div className="grid grid-cols-3 gap-3">
              {product.variants.map((variant) => {
                const isSelected = variant.id === selectedVariant?.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    disabled={!variant.is_available}
                    onClick={() => setSelectedVariantId(variant.id)}
                    className={`p-3 rounded-xl text-left border transition-colors cursor-pointer disabled:opacity-45 ${
                      isSelected
                        ? 'border-[#75472E] bg-[#F7F2E9] text-[#2B1B14]'
                        : 'border-[#2B1B14]/15 bg-white hover:border-[#75472E]/50 text-[#2B1B14]/85'
                    }`}
                  >
                    <p className="text-sm font-semibold">
                      {variant.category?.name || variant.label}
                    </p>
                    <p className="text-xs text-[#75472E] tabular-nums mt-0.5">
                      {formatRs(variant.price)}
                    </p>
                  </button>
                );
              })}
            </div>
            {selectedVariant?.unit_description && (
              <p className="text-xs text-[#2B1B14]/60">
                {selectedVariant.unit_description} · SKU {selectedVariant.sku}
              </p>
            )}
          </div>

          {/* Quantity + Add CTA */}
          <div className="flex items-center gap-4 pt-2">
            <div className="inline-flex items-center border border-[#2B1B14]/20 rounded-lg bg-white h-12">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="w-11 h-full inline-flex items-center justify-center text-[#2B1B14]/70 hover:text-[#2B1B14] cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center text-sm font-semibold tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(100, q + 1))}
                aria-label="Increase quantity"
                className="w-11 h-full inline-flex items-center justify-center text-[#2B1B14]/70 hover:text-[#2B1B14] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              disabled={!selectedVariant?.is_available}
              className="flex-1 h-12 inline-flex items-center justify-center gap-2 px-6 text-sm font-medium rounded-lg bg-[#75472E] text-[#FDFBF7] hover:bg-[#5E3824] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {added ? (
                <>
                  <Check className="w-4 h-4" />
                  Added to Bag
                </>
              ) : (
                <>
                  Add to Bag ·{' '}
                  <span className="tabular-nums">
                    {formatRs((selectedVariant?.price || 0) * quantity)}
                  </span>
                </>
              )}
            </button>
          </div>

          <div className="pt-5 border-t border-[#2B1B14]/10 space-y-2 text-xs text-[#2B1B14]/70 leading-relaxed">
            <p>
              {Math.round(settings.discount_rate * 100)}% discount applies automatically
              when your order subtotal is strictly over {formatRs(settings.discount_threshold)}.
            </p>
            <p>
              Delivery orders require at least {formatRs(settings.min_delivery_subtotal)}.
              Pickup orders have no minimum. Cash on Delivery & Cash on Pickup accepted.
            </p>
          </div>
        </div>
      </div>

      {/* Related flavors */}
      <section className="mt-20 pt-12 border-t border-[#2B1B14]/10">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#2B1B14] mb-8">
          More from Creamy Studio
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {otherProducts.map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </div>
      </section>
    </div>
  );
}
