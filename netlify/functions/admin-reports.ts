import type { Context } from '@netlify/functions';
import {
  getServiceClient,
  jsonResponse,
  optionsResponse,
  requireAdmin,
  roundCurrency,
} from './_shared/supabase.ts';

export default async (req: Request, _context: Context): Promise<Response> => {
  const origin = req.headers.get('origin');
  if (req.method === 'OPTIONS') return optionsResponse(origin);
  if (req.method !== 'GET') {
    return jsonResponse(405, { error: 'Method not allowed.' }, origin);
  }

  try {
    const supabase = getServiceClient();
    const auth = await requireAdmin(req, supabase);
    if (!auth.ok) {
      return jsonResponse(auth.status, { error: auth.message }, origin);
    }

    const url = new URL(req.url);
    const daysParam = Number(url.searchParams.get('days') || '30');
    const days = Number.isFinite(daysParam) && daysParam > 0 && daysParam <= 365 ? daysParam : 30;
    const sinceIso = new Date(Date.now() - days * 86400 * 1000).toISOString();

    const [ordersRes, itemsRes, invRes, customersRes] = await Promise.all([
      supabase
        .from('orders')
        .select('*')
        .gte('created_at', sinceIso)
        .order('created_at', { ascending: false }),
      supabase
        .from('order_items')
        .select('category_name, flavor_name, quantity, line_total, order_id, orders!inner(order_status, created_at)')
        .gte('orders.created_at', sinceIso),
      supabase.from('inventory').select('*').order('name', { ascending: true }),
      supabase.from('customers').select('id', { count: 'exact', head: true }),
    ]);

    const orders = ordersRes.data || [];
    const activeOrders = orders.filter((o) => o.order_status !== 'cancelled');

    const totalRevenue = roundCurrency(
      activeOrders.reduce((acc, o) => acc + Number(o.total_amount), 0)
    );
    const grossSubtotal = roundCurrency(
      activeOrders.reduce((acc, o) => acc + Number(o.subtotal), 0)
    );
    const totalDiscounts = roundCurrency(
      activeOrders.reduce((acc, o) => acc + Number(o.discount_amount), 0)
    );
    const totalDeliveryFees = roundCurrency(
      activeOrders.reduce((acc, o) => acc + Number(o.delivery_fee), 0)
    );
    const discountedOrderCount = activeOrders.filter(
      (o) => Number(o.discount_amount) > 0
    ).length;

    const statusCounts: Record<string, number> = {};
    for (const o of orders) {
      statusCounts[o.order_status] = (statusCounts[o.order_status] || 0) + 1;
    }

    const byFlavor = new Map<string, { name: string; units: number; revenue: number }>();
    const byCategory = new Map<string, { name: string; units: number; revenue: number }>();

    for (const item of (itemsRes.data || []) as unknown as Array<{
      category_name: string;
      flavor_name: string;
      quantity: number;
      line_total: number;
      orders: { order_status: string } | Array<{ order_status: string }> | null;
    }>) {
      const parentOrder = Array.isArray(item.orders) ? item.orders[0] : item.orders;
      if (parentOrder?.order_status === 'cancelled') continue;
      const f = byFlavor.get(item.flavor_name) || { name: item.flavor_name, units: 0, revenue: 0 };
      f.units += Number(item.quantity);
      f.revenue = roundCurrency(f.revenue + Number(item.line_total));
      byFlavor.set(item.flavor_name, f);

      const c = byCategory.get(item.category_name) || {
        name: item.category_name,
        units: 0,
        revenue: 0,
      };
      c.units += Number(item.quantity);
      c.revenue = roundCurrency(c.revenue + Number(item.line_total));
      byCategory.set(item.category_name, c);
    }

    const inventory = invRes.data || [];
    const lowStockItems = inventory.filter(
      (i) => i.track_stock && Number(i.quantity) <= Number(i.reorder_level)
    );

    const byDay = new Map<string, { date: string; orders: number; revenue: number }>();
    for (const o of activeOrders) {
      const day = String(o.created_at).slice(0, 10);
      const entry = byDay.get(day) || { date: day, orders: 0, revenue: 0 };
      entry.orders += 1;
      entry.revenue = roundCurrency(entry.revenue + Number(o.total_amount));
      byDay.set(day, entry);
    }

    return jsonResponse(
      200,
      {
        rangeDays: days,
        summary: {
          totalRevenue,
          grossSubtotal,
          totalDiscounts,
          totalDeliveryFees,
          totalOrders: orders.length,
          activeOrders: activeOrders.length,
          discountedOrderCount,
          avgOrderValue:
            activeOrders.length > 0 ? roundCurrency(totalRevenue / activeOrders.length) : 0,
          totalCustomers: customersRes.count || 0,
          lowStockCount: lowStockItems.length,
        },
        statusCounts,
        flavorBreakdown: Array.from(byFlavor.values()).sort((a, b) => b.revenue - a.revenue),
        categoryBreakdown: Array.from(byCategory.values()).sort((a, b) => b.revenue - a.revenue),
        dailyTrend: Array.from(byDay.values()).sort((a, b) => a.date.localeCompare(b.date)),
        lowStockItems,
      },
      origin
    );
  } catch (err) {
    console.error('admin-reports error:', err);
    return jsonResponse(500, { error: 'Unable to generate report right now.' }, origin);
  }
};
