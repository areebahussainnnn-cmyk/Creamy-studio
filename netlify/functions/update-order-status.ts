import type { Context } from '@netlify/functions';
import { z } from 'zod';
import {
  getServiceClient,
  jsonResponse,
  optionsResponse,
  requireAdmin,
  roundCurrency,
} from './_shared/supabase.ts';

const updateOrderSchema = z.object({
  orderId: z.string().uuid(),
  orderStatus: z
    .enum([
      'pending',
      'confirmed',
      'preparing',
      'ready_for_pickup',
      'out_for_delivery',
      'completed',
      'cancelled',
    ])
    .optional(),
  paymentStatus: z.enum(['unpaid', 'paid', 'refunded', 'failed']).optional(),
});

export default async (req: Request, _context: Context): Promise<Response> => {
  const origin = req.headers.get('origin');
  if (req.method === 'OPTIONS') return optionsResponse(origin);
  if (req.method !== 'PATCH' && req.method !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed.' }, origin);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonResponse(400, { error: 'Invalid JSON request body.' }, origin);
  }

  const parsed = updateOrderSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse(400, { error: 'Invalid order update payload.' }, origin);
  }

  try {
    const supabase = getServiceClient();
    const auth = await requireAdmin(req, supabase);
    if (!auth.ok) {
      return jsonResponse(auth.status, { error: auth.message }, origin);
    }

    const { orderId, orderStatus, paymentStatus } = parsed.data;
    if (!orderStatus && !paymentStatus) {
      return jsonResponse(400, { error: 'No updates supplied.' }, origin);
    }

    const { data: existingOrder, error: fetchError } = await supabase
      .from('orders')
      .select('*, order_items (*)')
      .eq('id', orderId)
      .maybeSingle();

    if (fetchError || !existingOrder) {
      return jsonResponse(404, { error: 'Order not found.' }, origin);
    }

    const updates: Record<string, string> = {};
    if (orderStatus) updates.order_status = orderStatus;
    if (paymentStatus) updates.payment_status = paymentStatus;

    const { data: updated, error: updateError } = await supabase
      .from('orders')
      .update(updates)
      .eq('id', orderId)
      .select('*')
      .single();

    if (updateError || !updated) {
      throw new Error('Failed to update order.');
    }

    // Restore tracked stock when moving from non-cancelled to cancelled
    if (orderStatus === 'cancelled' && existingOrder.order_status !== 'cancelled') {
      const items = (existingOrder.order_items || []) as Array<{
        variant_id: string | null;
        quantity: number;
      }>;
      for (const item of items) {
        if (!item.variant_id) continue;
        const { data: invRow } = await supabase
          .from('inventory')
          .select('id, quantity, track_stock')
          .eq('variant_id', item.variant_id)
          .maybeSingle();
        if (invRow && invRow.track_stock) {
          const nextQty = roundCurrency(Number(invRow.quantity) + item.quantity);
          await supabase.from('inventory').update({ quantity: nextQty }).eq('id', invRow.id);
          await supabase.from('inventory_transactions').insert({
            inventory_id: invRow.id,
            transaction_type: 'return',
            quantity_change: item.quantity,
            quantity_after: nextQty,
            order_id: existingOrder.id,
            reason: `Cancelled order ${existingOrder.order_number}`,
            performed_by: auth.user.id,
          });
        }
      }
    }

    return jsonResponse(200, { order: updated }, origin);
  } catch (err) {
    console.error('update-order-status error:', err);
    return jsonResponse(500, { error: 'Unable to update order status.' }, origin);
  }
};
