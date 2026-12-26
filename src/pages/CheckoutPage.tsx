import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { calculateOrderPricing, formatRs } from '../lib/pricing.ts';
import { callFunction, isSupabaseConfigured } from '../lib/supabase.ts';
import type { OrderRecord } from '../types/index.ts';

export function CheckoutPage() {
  const navigate = useNavigate();
  const { items, fulfillmentType, subtotal, setFulfillmentType, clearCart } = useCart();
  const { settings } = useStore();
  const { user, profile, session } = useAuth();

  const [customerName, setCustomerName] = useState(profile?.full_name || '');
  const [customerPhone, setCustomerPhone] = useState(profile?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryCity, setDeliveryCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pricing = calculateOrderPricing(subtotal, fulfillmentType, settings);

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-[#2B1B14]">
          Nothing to check out yet
        </h1>
        <p className="text-sm text-[#2B1B14]/65">
          Add your favorite scoops, tubs, or cones before proceeding to checkout.
        </p>
        <Link
          to="/shop"
          className="inline-block px-6 py-3 text-sm font-medium rounded-lg bg-[#75472E] text-[#FDFBF7]"
        >
          Go to Shop
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!pricing.deliveryAllowed) {
      setError(
        `Delivery orders require a minimum subtotal of ${formatRs(
          settings.min_delivery_subtotal
        )}. Switch to Pickup or add more items.`
      );
      return;
    }

    if (fulfillmentType === 'delivery' && deliveryAddress.trim().length < 5) {
      setError('Please enter a complete delivery street address.');
      return;
    }

    if (!isSupabaseConfigured) {
      setError(
        'Checkout submission requires Supabase and Netlify Functions to be connected. Configure VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, and SUPABASE_SERVICE_ROLE_KEY in your environment settings to save live orders.'
      );
      return;
    }

    setSubmitting(true);
    try {
      // Only send variantId + quantity; server computes authoritative prices, discounts, and fees.
      const res = await callFunction<{ order: OrderRecord }>('create-order', {
        method: 'POST',
        accessToken: session?.access_token || null,
        body: {
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim(),
          fulfillmentType,
          deliveryAddress: fulfillmentType === 'delivery' ? deliveryAddress.trim() : '',
          deliveryCity: fulfillmentType === 'delivery' ? deliveryCity.trim() : '',
          postalCode: fulfillmentType === 'delivery' ? postalCode.trim() : '',
          notes: notes.trim(),
          items: items.map((item) => ({
            variantId: item.variantId,
            quantity: item.quantity,
          })),
        },
      });

      clearCart();
      navigate(`/order-confirmation/${encodeURIComponent(res.order.order_number)}`, {
        state: { order: res.order },
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to place your order right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="pb-6 border-b border-[#2B1B14]/10">
        <p className="text-sm font-medium text-[#75472E]">Cash on delivery or pickup</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#2B1B14] mt-1">
          Checkout
        </h1>
      </div>

      {!isSupabaseConfigured && (
        <div className="mt-6 p-4 rounded-xl bg-[#F2D4A0]/35 border border-[#C99432]/40 text-sm text-[#2B1B14]">
          Live order saving is paused because Supabase environment variables are not
          configured in this preview. Order calculations below match production rules.
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-10 mt-8 items-start"
      >
        <div className="lg:col-span-7 space-y-8">
          {/* Fulfillment */}
          <section className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#2B1B14]">
              1. Fulfillment method
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setFulfillmentType('delivery')}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  fulfillmentType === 'delivery'
                    ? 'border-[#75472E] bg-[#F7F2E9]'
                    : 'border-[#2B1B14]/15 bg-white hover:border-[#75472E]/50'
                }`}
              >
                <p className="text-sm font-semibold text-[#2B1B14]">
                  Home Delivery (Cash on Delivery)
                </p>
                <p className="text-xs text-[#2B1B14]/65 mt-1">
                  Minimum subtotal: {formatRs(settings.min_delivery_subtotal)} · Fee:{' '}
                  {formatRs(settings.delivery_fee)}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setFulfillmentType('pickup')}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  fulfillmentType === 'pickup'
                    ? 'border-[#75472E] bg-[#F7F2E9]'
                    : 'border-[#2B1B14]/15 bg-white hover:border-[#75472E]/50'
                }`}
              >
                <p className="text-sm font-semibold text-[#2B1B14]">
                  Studio Pickup (Cash on Pickup)
                </p>
                <p className="text-xs text-[#2B1B14]/65 mt-1">
                  No minimum order subtotal · Fee: Rs. 0
                </p>
              </button>
            </div>
          </section>

          {/* Customer details */}
          <section className="space-y-4 pt-6 border-t border-[#2B1B14]/10">
            <h2 className="font-display text-xl font-semibold text-[#2B1B14]">
              2. Contact details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#2B1B14]/80 mb-1.5">
                  Full name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#2B1B14]/15 bg-white focus:border-[#75472E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#2B1B14]/80 mb-1.5">
                  Phone number *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="03XX-XXXXXXX"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#2B1B14]/15 bg-white focus:border-[#75472E] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2B1B14]/80 mb-1.5">
                Email (optional, for order updates)
              </label>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#2B1B14]/15 bg-white focus:border-[#75472E] focus:outline-none"
              />
            </div>
          </section>

          {/* Delivery address */}
          {fulfillmentType === 'delivery' && (
            <section className="space-y-4 pt-6 border-t border-[#2B1B14]/10">
              <h2 className="font-display text-xl font-semibold text-[#2B1B14]">
                3. Delivery address
              </h2>
              <div>
                <label className="block text-xs font-medium text-[#2B1B14]/80 mb-1.5">
                  Street address *
                </label>
                <input
                  type="text"
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#2B1B14]/15 bg-white focus:border-[#75472E] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#2B1B14]/80 mb-1.5">
                    City
                  </label>
                  <input
                    type="text"
                    value={deliveryCity}
                    onChange={(e) => setDeliveryCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#2B1B14]/15 bg-white focus:border-[#75472E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2B1B14]/80 mb-1.5">
                    Postal code
                  </label>
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#2B1B14]/15 bg-white focus:border-[#75472E] focus:outline-none"
                  />
                </div>
              </div>
            </section>
          )}

          {/* Notes + Payment info */}
          <section className="space-y-4 pt-6 border-t border-[#2B1B14]/10">
            <h2 className="font-display text-xl font-semibold text-[#2B1B14]">
              {fulfillmentType === 'delivery' ? '4.' : '3.'} Payment & notes
            </h2>
            <p className="text-sm text-[#2B1B14]/75 bg-[#F7F2E9] p-4 rounded-xl border border-[#2B1B14]/8">
              Payment method:{' '}
              <strong className="text-[#2B1B14]">
                {fulfillmentType === 'delivery'
                  ? 'Cash on Delivery (Unpaid until delivered)'
                  : 'Cash on Pickup (Unpaid until collected)'}
              </strong>
              . Online payment gateways are not enabled yet.
            </p>
            <div>
              <label className="block text-xs font-medium text-[#2B1B14]/80 mb-1.5">
                Order notes (optional)
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any delivery instructions or pickup time preference..."
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#2B1B14]/15 bg-white focus:border-[#75472E] focus:outline-none"
              />
            </div>
          </section>
        </div>

        {/* Summary column */}
        <aside className="lg:col-span-5 bg-white border border-[#2B1B14]/10 rounded-xl p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-xl font-semibold text-[#2B1B14]">
            Order Summary
          </h2>

          <ul className="divide-y divide-[#2B1B14]/8 max-h-72 overflow-y-auto pr-1">
            {items.map((item) => (
              <li
                key={item.variantId}
                className="py-3 flex items-center justify-between gap-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium text-[#2B1B14] truncate">
                    {item.productName}
                  </p>
                  <p className="text-xs text-[#75472E]">
                    {item.categoryName} × {item.quantity}
                  </p>
                </div>
                <span className="font-medium tabular-nums shrink-0">
                  {formatRs(item.unitPrice * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="space-y-2 text-sm pt-4 border-t border-[#2B1B14]/10">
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
              <dt>Total due on {fulfillmentType}</dt>
              <dd className="tabular-nums">{formatRs(pricing.totalAmount)}</dd>
            </div>
          </dl>

          {!pricing.deliveryAllowed && (
            <p className="text-xs text-[#991B1B] bg-[#F3A4B9]/30 px-3.5 py-2.5 rounded-lg font-medium">
              Delivery requires at least {formatRs(settings.min_delivery_subtotal)}. Add{' '}
              {formatRs(pricing.amountNeededForDelivery)} more or choose Pickup.
            </p>
          )}

          {error && (
            <p
              role="alert"
              className="text-xs text-[#991B1B] bg-[#F3A4B9]/25 border border-[#991B1B]/20 px-3.5 py-2.5 rounded-lg"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || !pricing.deliveryAllowed}
            className="w-full py-3.5 text-sm font-medium rounded-lg bg-[#75472E] text-[#FDFBF7] hover:bg-[#5E3824] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {submitting ? 'Confirming order...' : `Place Order (${formatRs(pricing.totalAmount)})`}
          </button>

          <p className="text-[11px] text-[#2B1B14]/55 text-center leading-relaxed">
            Final prices, discounts, and stock availability are verified securely on
            the server before your order is saved.
          </p>
        </aside>
      </form>
    </div>
  );
}
