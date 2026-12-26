import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { callFunction, isSupabaseConfigured } from '../lib/supabase.ts';
import { useAuth } from '../context/AuthContext.tsx';
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
  PAYMENT_STATUS_LABELS,
  formatRs,
} from '../lib/pricing.ts';
import type { OrderRecord, OrderStatus } from '../types/index.ts';

const DELIVERY_STEPS: OrderStatus[] = [
  'pending',
  'confirmed',
  'preparing',
  'out_for_delivery',
  'completed',
];

const PICKUP_STEPS: OrderStatus[] = [
  'pending',
  'confirmed',
  'preparing',
  'ready_for_pickup',
  'completed',
];

export function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const { session } = useAuth();
  const [orderNumber, setOrderNumber] = useState(searchParams.get('order') || '');
  const [phone, setPhone] = useState('');
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTrack = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setOrder(null);

    if (!isSupabaseConfigured) {
      setError('Order tracking connects once Supabase environment variables are configured.');
      return;
    }

    setLoading(true);
    try {
      const res = await callFunction<{ order: OrderRecord }>('track-order', {
        method: 'GET',
        accessToken: session?.access_token || null,
        query: {
          orderNumber: orderNumber.trim().toUpperCase(),
          phone: phone.trim(),
        },
      });
      setOrder(res.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to find that order.');
    } finally {
      setLoading(false);
    }
  };

  const steps = order
    ? order.fulfillment_type === 'delivery'
      ? DELIVERY_STEPS
      : PICKUP_STEPS
    : [];
  const currentIndex = order ? steps.indexOf(order.order_status) : -1;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div>
        <p className="text-sm font-medium text-[#75472E]">Order lookup</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#2B1B14] mt-1">
          Track Your Order
        </h1>
        <p className="text-sm text-[#2B1B14]/65 mt-2">
          Enter your order reference number and phone number to check live preparation
          and payment status.
        </p>
      </div>

      <form
        onSubmit={handleTrack}
        className="bg-white border border-[#2B1B14]/10 rounded-2xl p-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#2B1B14]/80 mb-1.5">
              Order number *
            </label>
            <input
              type="text"
              required
              placeholder="CS-261224-ABCD"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#2B1B14]/15 bg-white uppercase focus:border-[#75472E] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#2B1B14]/80 mb-1.5">
              Phone number {session ? '(optional if signed in)' : '*'}
            </label>
            <input
              type="tel"
              required={!session}
              placeholder="03XX-XXXXXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#2B1B14]/15 bg-white focus:border-[#75472E] focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="text-xs text-[#991B1B] bg-[#F3A4B9]/25 px-3.5 py-2.5 rounded-lg">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-medium rounded-lg bg-[#75472E] text-[#FDFBF7] hover:bg-[#5E3824] disabled:opacity-50 cursor-pointer"
        >
          <Search className="w-4 h-4" />
          {loading ? 'Looking up...' : 'Check Status'}
        </button>
      </form>

      {order && (
        <div className="bg-white border border-[#2B1B14]/10 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#2B1B14]/10">
            <div>
              <p className="text-xs text-[#2B1B14]/55">Order reference</p>
              <p className="font-display text-2xl font-bold text-[#2B1B14] tabular-nums">
                {order.order_number}
              </p>
              <p className="text-xs text-[#2B1B14]/60 mt-1">
                {new Date(order.created_at).toLocaleString()} · {order.fulfillment_type}
              </p>
            </div>
            <div className="text-right">
              <p className={`text-sm font-semibold ${ORDER_STATUS_STYLES[order.order_status]}`}>
                {ORDER_STATUS_LABELS[order.order_status]}
              </p>
              <p className="text-xs text-[#2B1B14]/65 mt-0.5">
                Payment: {PAYMENT_STATUS_LABELS[order.payment_status]}
              </p>
            </div>
          </div>

          {order.order_status !== 'cancelled' && (
            <ol className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              {steps.map((step, idx) => {
                const reached = currentIndex >= idx;
                return (
                  <li
                    key={step}
                    className={`p-3 rounded-lg border text-xs ${
                      reached
                        ? 'border-[#75472E] bg-[#F7F2E9] text-[#2B1B14] font-medium'
                        : 'border-[#2B1B14]/10 text-[#2B1B14]/45'
                    }`}
                  >
                    <p className="tabular-nums text-[11px] mb-1">0{idx + 1}</p>
                    <p>{ORDER_STATUS_LABELS[step]}</p>
                  </li>
                );
              })}
            </ol>
          )}

          <ul className="divide-y divide-[#2B1B14]/8 border-t border-b border-[#2B1B14]/10">
            {(order.items || order.order_items || []).map((item, i) => (
              <li key={item.id || i} className="py-3 flex justify-between text-sm">
                <span>
                  {item.product_name} ({item.category_name}) × {item.quantity}
                </span>
                <span className="tabular-nums font-medium">{formatRs(item.line_total)}</span>
              </li>
            ))}
          </ul>

          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between text-[#2B1B14]/70">
              <dt>Subtotal</dt>
              <dd className="tabular-nums">{formatRs(order.subtotal)}</dd>
            </div>
            {Number(order.discount_amount) > 0 && (
              <div className="flex justify-between text-[#166534]">
                <dt>Discount ({Math.round(Number(order.discount_rate) * 100)}%)</dt>
                <dd className="tabular-nums">− {formatRs(order.discount_amount)}</dd>
              </div>
            )}
            <div className="flex justify-between text-[#2B1B14]/70">
              <dt>Delivery fee</dt>
              <dd className="tabular-nums">{formatRs(order.delivery_fee)}</dd>
            </div>
            <div className="flex justify-between font-semibold text-[#2B1B14] pt-2 border-t border-[#2B1B14]/10">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatRs(order.total_amount)}</dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  );
}
