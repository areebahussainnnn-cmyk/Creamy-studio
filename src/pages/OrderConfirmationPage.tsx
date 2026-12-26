import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS, formatRs } from '../lib/pricing.ts';
import type { OrderRecord } from '../types/index.ts';

export function OrderConfirmationPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const location = useLocation();
  const order = (location.state as { order?: OrderRecord } | null)?.order;
  const items = order?.items || order?.order_items || [];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
      <div className="bg-white border border-[#2B1B14]/10 rounded-2xl p-8 sm:p-10 space-y-6">
        <div className="flex items-start gap-4">
          <CheckCircle2 className="w-9 h-9 text-[#166534] shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-medium text-[#75472E]">Order confirmed</p>
            <h1 className="font-display text-3xl font-bold text-[#2B1B14] mt-1">
              Thank you for ordering from Creamy Studio
            </h1>
            <p className="text-sm text-[#2B1B14]/70 mt-2">
              Order reference:{' '}
              <span className="font-semibold text-[#2B1B14] tabular-nums">
                {order?.order_number || orderNumber}
              </span>
            </p>
          </div>
        </div>

        {order && (
          <div className="pt-6 border-t border-[#2B1B14]/10 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-xs text-[#2B1B14]/55">Order status</p>
                <p className="font-medium text-[#2B1B14] mt-0.5">
                  {ORDER_STATUS_LABELS[order.order_status]}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#2B1B14]/55">Payment status</p>
                <p className="font-medium text-[#2B1B14] mt-0.5">
                  {PAYMENT_STATUS_LABELS[order.payment_status]}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#2B1B14]/55">Fulfillment</p>
                <p className="font-medium text-[#2B1B14] capitalize mt-0.5">
                  {order.fulfillment_type}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#2B1B14]/55">Total due</p>
                <p className="font-semibold text-[#2B1B14] tabular-nums mt-0.5">
                  {formatRs(order.total_amount)}
                </p>
              </div>
            </div>

            {items.length > 0 && (
              <ul className="divide-y divide-[#2B1B14]/8 border-t border-b border-[#2B1B14]/10">
                {items.map((item, i) => (
                  <li
                    key={item.id || `${item.sku}-${i}`}
                    className="py-3 flex justify-between text-sm"
                  >
                    <div>
                      <p className="font-medium text-[#2B1B14]">{item.product_name}</p>
                      <p className="text-xs text-[#75472E]">
                        {item.category_name} × {item.quantity} · {formatRs(item.unit_price)}
                      </p>
                    </div>
                    <span className="font-medium tabular-nums">
                      {formatRs(item.line_total)}
                    </span>
                  </li>
                ))}
              </ul>
            )}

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
                <dt>Final total</dt>
                <dd className="tabular-nums">{formatRs(order.total_amount)}</dd>
              </div>
            </dl>
          </div>
        )}

        <div className="pt-4 flex flex-wrap gap-3">
          <Link
            to={`/track?order=${encodeURIComponent(order?.order_number || orderNumber || '')}`}
            className="px-5 py-2.5 text-sm font-medium rounded-lg bg-[#75472E] text-[#FDFBF7] hover:bg-[#5E3824] transition-colors"
          >
            Track Order
          </Link>
          <Link
            to="/shop"
            className="px-5 py-2.5 text-sm font-medium rounded-lg border border-[#2B1B14]/20 text-[#2B1B14] hover:bg-[#F7F2E9] transition-colors"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
