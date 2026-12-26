import type { Context } from '@netlify/functions';
import {
  getAuthenticatedUser,
  getServiceClient,
  jsonResponse,
  normalizePhone,
  optionsResponse,
} from './_shared/supabase.ts';

export default async (req: Request, _context: Context): Promise<Response> => {
  const origin = req.headers.get('origin');
  if (req.method === 'OPTIONS') return optionsResponse(origin);
  if (req.method !== 'GET') {
    return jsonResponse(405, { error: 'Method not allowed.' }, origin);
  }

  const url = new URL(req.url);
  const orderNumber = (url.searchParams.get('orderNumber') || '').trim().toUpperCase();
  const phone = (url.searchParams.get('phone') || '').trim();

  if (!orderNumber) {
    return jsonResponse(400, { error: 'Order number is required.' }, origin);
  }

  try {
    const supabase = getServiceClient();
    const user = await getAuthenticatedUser(req, supabase);

    const { data: order, error } = await supabase
      .from('orders')
      .select('*, order_items (*)')
      .eq('order_number', orderNumber)
      .maybeSingle();

    if (error || !order) {
      return jsonResponse(404, { error: 'Order not found. Check your order number and phone.' }, origin);
    }

    const isOwner = user && order.user_id && user.id === order.user_id;
    const isAdmin = user && user.role === 'admin';
    const providedDigits = normalizePhone(phone);
    const orderDigits = normalizePhone(order.customer_phone || '');
    const phoneMatches =
      providedDigits.length >= 4 &&
      (orderDigits === providedDigits || orderDigits.endsWith(providedDigits));

    if (!isOwner && !isAdmin && !phoneMatches) {
      return jsonResponse(
        403,
        { error: 'Please provide the phone number used when placing this order.' },
        origin
      );
    }

    return jsonResponse(
      200,
      {
        order: {
          id: order.id,
          order_number: order.order_number,
          customer_name: order.customer_name,
          fulfillment_type: order.fulfillment_type,
          delivery_city: order.delivery_city,
          subtotal: Number(order.subtotal),
          discount_rate: Number(order.discount_rate),
          discount_amount: Number(order.discount_amount),
          delivery_fee: Number(order.delivery_fee),
          total_amount: Number(order.total_amount),
          payment_method: order.payment_method,
          payment_status: order.payment_status,
          order_status: order.order_status,
          created_at: order.created_at,
          updated_at: order.updated_at,
          items: order.order_items || [],
        },
      },
      origin
    );
  } catch (err) {
    console.error('track-order error:', err);
    return jsonResponse(500, { error: 'Unable to look up order right now.' }, origin);
  }
};
