import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../context/CartContext.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { calculateOrderPricing, formatRs } from '../lib/pricing.ts';
import { ProductImage } from '../components/ProductImage.tsx';

export function CartPage() {
  const {
    items,
    fulfillmentType,
    subtotal,
    setFulfillmentType,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const { settings } = useStore();

  const pricing = calculateOrderPricing(subtotal, fulfillmentType, settings);

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-5">
        <ShoppingBag className="w-12 h-12 text-[#75472E]/35 mx-auto" strokeWidth={1.5} />
        <h1 className="font-display text-3xl font-bold text-[#2B1B14]">
          Your shopping cart is empty
        </h1>
        <p className="text-sm text-[#2B1B14]/65 max-w-md mx-auto">
          Add scoops, shareable tubs, or golden waffle cones to calculate your order total
          and eligible discounts.
        </p>
        <Link
          to="/shop"
          className="inline-block px-6 py-3 text-sm font-medium rounded-lg bg-[#75472E] text-[#FDFBF7] hover:bg-[#5E3824] transition-colors"
        >
          Browse Flavors
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex items-end justify-between gap-4 pb-6 border-b border-[#2B1B14]/10">
        <div>
          <p className="text-sm font-medium text-[#75472E]">Review your order</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#2B1B14] mt-1">
            Shopping Cart
          </h1>
        </div>
        <button
          type="button"
          onClick={clearCart}
          className="text-xs font-medium text-[#991B1B] hover:underline cursor-pointer"
        >
          Clear cart
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 mt-8 items-start">
        <div className="lg:col-span-8 divide-y divide-[#2B1B14]/10 border-b border-[#2B1B14]/10">
          {items.map((item) => (
            <div key={item.variantId} className="py-6 flex gap-5">
              <Link
                to={`/product/${item.productSlug}`}
                className="w-24 sm:w-28 shrink-0 rounded-xl overflow-hidden"
              >
                <ProductImage
                  src={item.imageUrl}
                  alt={item.productName}
                  accentHex={item.accentHex}
                  aspectClass="aspect-[4/3]"
                />
              </Link>
              <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <Link
                      to={`/product/${item.productSlug}`}
                      className="font-display text-lg font-semibold text-[#2B1B14] hover:text-[#75472E]"
                    >
                      {item.productName}
                    </Link>
                    <p className="text-xs text-[#75472E] mt-0.5">
                      {item.categoryName} · {formatRs(item.unitPrice)} each
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.variantId)}
                    aria-label={`Remove ${item.productName}`}
                    className="p-2 text-[#2B1B14]/45 hover:text-[#991B1B] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div className="inline-flex items-center border border-[#2B1B14]/15 rounded-lg bg-white">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                      aria-label="Decrease quantity"
                      className="w-9 h-9 inline-flex items-center justify-center hover:bg-[#F7F2E9] cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-10 text-center text-sm font-medium tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                      aria-label="Increase quantity"
                      className="w-9 h-9 inline-flex items-center justify-center hover:bg-[#F7F2E9] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <span className="text-base font-semibold text-[#2B1B14] tabular-nums">
                    {formatRs(item.unitPrice * item.quantity)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary card */}
        <aside className="lg:col-span-4 bg-white border border-[#2B1B14]/10 rounded-xl p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-xl font-semibold text-[#2B1B14]">
            Order Summary
          </h2>

          <div className="grid grid-cols-2 p-1 rounded-lg bg-[#F7F2E9] border border-[#2B1B14]/8">
            <button
              type="button"
              onClick={() => setFulfillmentType('delivery')}
              className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                fulfillmentType === 'delivery'
                  ? 'bg-white text-[#2B1B14] shadow-sm'
                  : 'text-[#2B1B14]/65'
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
                  : 'text-[#2B1B14]/65'
              }`}
            >
              Pickup
            </button>
          </div>

          {settings.discount_enabled && !pricing.qualifiesForDiscount && (
            <p className="text-xs text-[#75472E] bg-[#F2D4A0]/35 px-3.5 py-2.5 rounded-lg">
              Subtotal must be strictly greater than {formatRs(settings.discount_threshold)}{' '}
              for {Math.round(settings.discount_rate * 100)}% off. Add{' '}
              {formatRs(pricing.amountNeededForDiscount)} more to qualify.
            </p>
          )}
          {pricing.qualifiesForDiscount && (
            <p className="text-xs text-[#166534] bg-[#D5D66B]/30 px-3.5 py-2.5 rounded-lg font-medium">
              {Math.round(settings.discount_rate * 100)}% discount unlocked — saving{' '}
              {formatRs(pricing.discountAmount)}.
            </p>
          )}
          {!pricing.deliveryAllowed && (
            <p className="text-xs text-[#991B1B] bg-[#F3A4B9]/30 px-3.5 py-2.5 rounded-lg font-medium">
              Delivery requires at least {formatRs(settings.min_delivery_subtotal)}. Add{' '}
              {formatRs(pricing.amountNeededForDelivery)} more or choose Pickup.
            </p>
          )}

          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between text-[#2B1B14]/75">
              <dt>Subtotal</dt>
              <dd className="tabular-nums">{formatRs(pricing.subtotal)}</dd>
            </div>
            <div className="flex justify-between text-[#2B1B14]/75">
              <dt>
                Discount ({pricing.qualifiesForDiscount ? `${Math.round(pricing.discountRate * 100)}%` : '0%'})
              </dt>
              <dd
                className={`tabular-nums ${
                  pricing.discountAmount > 0 ? 'text-[#166534] font-medium' : ''
                }`}
              >
                {pricing.discountAmount > 0 ? `− ${formatRs(pricing.discountAmount)}` : 'Rs. 0'}
              </dd>
            </div>
            <div className="flex justify-between text-[#2B1B14]/75">
              <dt>{fulfillmentType === 'delivery' ? 'Delivery fee' : 'Pickup fee'}</dt>
              <dd className="tabular-nums">{formatRs(pricing.deliveryFee)}</dd>
            </div>
            <div className="flex justify-between text-base font-semibold text-[#2B1B14] pt-3 border-t border-[#2B1B14]/10">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatRs(pricing.totalAmount)}</dd>
            </div>
          </dl>

          <Link
            to="/checkout"
            className={`block w-full text-center py-3 text-sm font-medium rounded-lg transition-colors ${
              pricing.deliveryAllowed
                ? 'bg-[#75472E] text-[#FDFBF7] hover:bg-[#5E3824]'
                : 'bg-[#75472E]/40 text-white pointer-events-none'
            }`}
          >
            Proceed to Checkout
          </Link>
        </aside>
      </div>
    </div>
  );
}
