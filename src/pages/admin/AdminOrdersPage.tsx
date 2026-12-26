import { useCallback, useEffect, useState } from 'react';
import { callFunction, supabase } from '../../lib/supabase.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
  PAYMENT_STATUS_LABELS,
  formatRs,
} from '../../lib/pricing.ts';
import type { OrderRecord, OrderStatus, PaymentStatus } from '../../types/index.ts';

const STATUS_OPTIONS: OrderStatus[] = [
  'pending',
  'confirmed',
  'preparing',
  'ready_for_pickup',
  'out_for_delivery',
  'completed',
  'cancelled',
];

const PAYMENT_OPTIONS: PaymentStatus[] = ['unpaid', 'paid', 'refunded', 'failed'];

export function AdminOrdersPage() {
  const { session } = useAuth();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    let q = supabase
      .from('orders')
      .select('*, order_items (*)')
      .order('created_at', { ascending: false })
      .limit(100);
    if (statusFilter !== 'all') q = q.eq('order_status', statusFilter);
    const { data, error: err } = await q;
    if (err) setError(err.message);
    else setOrders((data || []) as OrderRecord[]);
    setLoading(false);
  }, [statusFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const updateOrder = async (
    orderId: string,
    payload: { orderStatus?: OrderStatus; paymentStatus?: PaymentStatus }
  ) => {
    setError(null);
    setNotice(null);
    try {
      await callFunction('update-order-status', {
        method: 'PATCH',
        accessToken: session?.access_token || null,
        body: { orderId, ...payload },
      });
      setNotice('Order updated securely.');
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update order.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#75472E]">Fulfillment</p>
          <h1 className="font-display text-3xl font-bold text-[#2B1B14] mt-1">
            Order Management
          </h1>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 text-sm bg-white border border-[#2B1B14]/15 rounded-lg"
        >
          <option value="all">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {ORDER_STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      {notice && (
        <p className="text-xs text-[#166534] bg-[#D5D66B]/30 px-4 py-2.5 rounded-lg">{notice}</p>
      )}
      {error && (
        <p role="alert" className="text-xs text-[#991B1B] bg-[#F3A4B9]/25 px-4 py-2.5 rounded-lg">
          {error}
        </p>
      )}

      {loading ? (
        <div className="h-64 bg-white rounded-xl animate-pulse border border-[#2B1B14]/10" />
      ) : orders.length === 0 ? (
        <div className="bg-white border border-dashed border-[#2B1B14]/20 rounded-xl p-12 text-center text-sm text-[#2B1B14]/65">
          No orders found for this filter.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <article
              key={order.id}
              className="bg-white border border-[#2B1B14]/10 rounded-xl p-5 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-[#2B1B14]/8">
                <div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-semibold text-[#2B1B14] tabular-nums">
                      {order.order_number}
                    </span>
                    <span className={`text-xs font-medium ${ORDER_STATUS_STYLES[order.order_status]}`}>
                      {ORDER_STATUS_LABELS[order.order_status]}
                    </span>
                  </div>
                  <p className="text-xs text-[#2B1B14]/65 mt-1">
                    {order.customer_name} · {order.customer_phone} · {order.fulfillment_type} ·{' '}
                    {new Date(order.created_at).toLocaleString()}
                  </p>
                  {order.delivery_address && (
                    <p className="text-xs text-[#2B1B14]/60 mt-0.5">
                      Address: {order.delivery_address}
                      {order.delivery_city ? `, ${order.delivery_city}` : ''}
                    </p>
                  )}
                </div>

                <div className="text-right">
                  <p className="text-lg font-bold text-[#2B1B14] tabular-nums">
                    {formatRs(order.total_amount)}
                  </p>
                  <p className="text-[11px] text-[#2B1B14]/55 tabular-nums">
                    Sub {formatRs(order.subtotal)} · Disc {formatRs(order.discount_amount)} · Fee{' '}
                    {formatRs(order.delivery_fee)}
                  </p>
                </div>
              </div>

              <ul className="text-xs text-[#2B1B14]/80 flex flex-wrap gap-x-5 gap-y-1">
                {(order.order_items || []).map((item) => (
                  <li key={item.id}>
                    {item.product_name} ({item.category_name}) × {item.quantity}
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[#2B1B14]/8">
                <label className="text-xs flex items-center gap-2">
                  <span className="text-[#2B1B14]/60">Order status:</span>
                  <select
                    value={order.order_status}
                    onChange={(e) =>
                      updateOrder(order.id, { orderStatus: e.target.value as OrderStatus })
                    }
                    className="px-2.5 py-1.5 text-xs rounded-lg border border-[#2B1B14]/15 bg-white"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {ORDER_STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-xs flex items-center gap-2">
                  <span className="text-[#2B1B14]/60">Payment status:</span>
                  <select
                    value={order.payment_status}
                    onChange={(e) =>
                      updateOrder(order.id, { paymentStatus: e.target.value as PaymentStatus })
                    }
                    className="px-2.5 py-1.5 text-xs rounded-lg border border-[#2B1B14]/15 bg-white"
                  >
                    {PAYMENT_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {PAYMENT_STATUS_LABELS[p]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
