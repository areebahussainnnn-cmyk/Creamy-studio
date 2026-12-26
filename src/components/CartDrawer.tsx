import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { calculateOrderPricing, formatRs } from '../lib/pricing.ts';
import { ProductImage } from './ProductImage.tsx';

export function CartDrawer() {
  const {
    items,
    fulfillmentType,
    subtotal,
    drawerOpen,
    setDrawerOpen,
    setFulfillmentType,
    updateQuantity,
    removeItem,
  } = useCart();
  const { settings } = useStore();

  const pricing = calculateOrderPricing(subtotal, fulfillmentType, settings);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && drawerOpen) setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, setDrawerOpen]);

  if (!drawerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      <div
        className="fixed inset-0 bg-[#2B1B14]/40 backdrop-blur-[2px] transition-opacity"
        onClick={() => setDrawerOpen(false)}
      />

      <aside className="relative z-10 w-full max-w-md h-full bg-[#FDFBF7] shadow-2xl flex flex-col border-l border-[#2B1B14]/10">
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#2B1B14]/10">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-xl font-semibold text-[#2B1B14]">
              Your Bag
            </h2>
            <span className="text-sm text-[#75472E]/80 tabular-nums">
              ({items.reduce((s, i) => s + i.quantity, 0)})
            </span>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close cart"
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-[#2B1B14]/70 hover:text-[#2B1B14] hover:bg-[#F7F2E9] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Fulfillment segmented toggle */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-2 p-1 rounded-lg bg-[#F7F2E9] border border-[#2B1B14]/8">
            <button
              type="button"
              onClick={() => setFulfillmentType('delivery')}
              className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                fulfillmentType === 'delivery'
                  ? 'bg-white text-[#2B1B14] shadow-sm'
                  : 'text-[#2B1B14]/65 hover:text-[#2B1B14]'
              }`}
            >
              Delivery
            </button>
            <button
              type="button"
              onClick={() => setFulfillmentType('pickup')}
              className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                fulfillmentType === 'pickup'
                  ? 'bg-white text-[#2B1B14] shadow-sm'
                  : 'text-[#2B1B14]/65 hover:text-[#2B1B14]'
              }`}
            >
              Pickup
            </button>
          </div>
        </div>

        {/* Line items */}
        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-[#2B1B14]/8">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 gap-4">
              <ShoppingBag className="w-10 h-10 text-[#75472E]/40" strokeWidth={1.5} />
              <div>
                <p className="font-display text-lg font-medium text-[#2B1B14]">
                  Your bag is empty
                </p>
                <p className="text-sm text-[#2B1B14]/60 mt-1">
                  Explore scoops, tubs, and crisp waffle cones.
                </p>
              </div>
              <Link
                to="/shop"
                onClick={() => setDrawerOpen(false)}
                className="px-5 py-2.5 text-sm font-medium rounded-lg bg-[#75472E] text-[#FDFBF7] hover:bg-[#5E3824] transition-colors"
              >
                Browse Flavors
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.variantId} className="py-4 flex gap-4">
                <div className="w-20 shrink-0 rounded-lg overflow-hidden">
                  <ProductImage
                    src={item.imageUrl}
                    alt={item.productName}
                    accentHex={item.accentHex}
                    aspectClass="aspect-square"
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        to={`/product/${item.productSlug}`}
                        onClick={() => setDrawerOpen(false)}
                        className="text-sm font-semibold text-[#2B1B14] hover:text-[#75472E] truncate block"
                      >
                        {item.productName}
                      </Link>
                      <p className="text-xs text-[#75472E]/80">
                        {item.categoryName} · {formatRs(item.unitPrice)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.variantId)}
                      aria-label={`Remove ${item.productName}`}
                      className="p-1 text-[#2B1B14]/40 hover:text-[#991B1B] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <div className="inline-flex items-center border border-[#2B1B14]/15 rounded-lg bg-white">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="w-8 h-8 inline-flex items-center justify-center text-[#2B1B14]/70 hover:text-[#2B1B14] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="w-8 h-8 inline-flex items-center justify-center text-[#2B1B14]/70 hover:text-[#2B1B14] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-semibold text-[#2B1B14] tabular-nums">
                      {formatRs(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Summary */}
        {items.length > 0 && (
          <div className="border-t border-[#2B1B14]/10 bg-white px-6 py-5 space-y-3">
            {settings.discount_enabled && !pricing.qualifiesForDiscount && (
              <p className="text-xs text-[#75472E]">
                Add {formatRs(pricing.amountNeededForDiscount)} more to unlock{' '}
                {Math.round(settings.discount_rate * 100)}% off (orders strictly over{' '}
                {formatRs(settings.discount_threshold)}).
              </p>
            )}
            {pricing.qualifiesForDiscount && (
              <p className="text-xs font-medium text-[#166534]">
                {Math.round(settings.discount_rate * 100)}% discount applied ({formatRs(pricing.discountAmount)} saved).
              </p>
            )}
            {!pricing.deliveryAllowed && (
              <p className="text-xs text-[#991B1B]">
                Delivery minimum is {formatRs(settings.min_delivery_subtotal)}. Add{' '}
                {formatRs(pricing.amountNeededForDelivery)} more or switch to Pickup.
              </p>
            )}

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#2B1B14]/75">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatRs(pricing.subtotal)}</span>
              </div>
              {pricing.discountAmount > 0 && (
                <div className="flex justify-between text-[#166534]">
                  <span>Discount ({Math.round(pricing.discountRate * 100)}%)</span>
                  <span className="tabular-nums">− {formatRs(pricing.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#2B1B14]/75">
                <span>{fulfillmentType === 'delivery' ? 'Delivery fee' : 'Pickup'}</span>
                <span className="tabular-nums">
                  {pricing.deliveryFee > 0 ? formatRs(pricing.deliveryFee) : 'Rs. 0'}
                </span>
              </div>
              <div className="flex justify-between font-semibold text-[#2B1B14] pt-2 border-t border-[#2B1B14]/10">
                <span>Total</span>
                <span className="tabular-nums">{formatRs(pricing.totalAmount)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <Link
                to="/cart"
                onClick={() => setDrawerOpen(false)}
                className="py-2.5 text-center text-sm font-medium rounded-lg border border-[#2B1B14]/20 text-[#2B1B14] hover:bg-[#F7F2E9] transition-colors"
              >
                View Cart
              </Link>
              <Link
                to="/checkout"
                onClick={() => setDrawerOpen(false)}
                className="py-2.5 text-center text-sm font-medium rounded-lg bg-[#75472E] text-[#FDFBF7] hover:bg-[#5E3824] transition-colors"
              >
                Checkout
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
