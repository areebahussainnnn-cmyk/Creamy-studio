import type { Context } from '@netlify/functions';
import { z } from 'zod';
import {
  DEFAULT_SETTINGS,
  computeOrderTotals,
  generateOrderNumber,
  getAuthenticatedUser,
  getServiceClient,
  jsonResponse,
  optionsResponse,
  roundCurrency,
  type BusinessSettingsRow,
} from './_shared/supabase.ts';

const createOrderSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  customerPhone: z.string().trim().min(7).max(30),
  customerEmail: z.string().trim().email().optional().or(z.literal('')),
  fulfillmentType: z.enum(['delivery', 'pickup']),
  deliveryAddress: z.string().trim().max(300).optional().or(z.literal('')),
  deliveryCity: z.string().trim().max(100).optional().or(z.literal('')),
  postalCode: z.string().trim().max(20).optional().or(z.literal('')),
  notes: z.string().trim().max(400).optional().or(z.literal('')),
  items: z
    .array(
      z.object({
        variantId: z.string().uuid(),
        quantity: z.number().int().min(1).max(100),
      })
    )
    .min(1)
    .max(50),
});

export default async (req: Request, _context: Context): Promise<Response> => {
  const origin = req.headers.get('origin');
  if (req.method === 'OPTIONS') return optionsResponse(origin);
  if (req.method !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed.' }, origin);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonResponse(400, { error: 'Invalid JSON request body.' }, origin);
  }

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse(
      400,
      {
        error: 'Please check your order details and try again.',
        issues: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      },
      origin
    );
  }

  const input = parsed.data;
  if (
    input.fulfillmentType === 'delivery' &&
    (!input.deliveryAddress || input.deliveryAddress.trim().length < 5)
  ) {
    return jsonResponse(
      400,
      { error: 'Please provide a complete delivery address.' },
      origin
    );
  }

  try {
    const supabase = getServiceClient();
    const user = await getAuthenticatedUser(req, supabase);

    // Fetch authoritative business settings from database
    const { data: settingsData } = await supabase
      .from('business_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    const settings: BusinessSettingsRow = settingsData
      ? {
          ...DEFAULT_SETTINGS,
          ...settingsData,
          delivery_fee: Number(settingsData.delivery_fee),
          min_delivery_subtotal: Number(settingsData.min_delivery_subtotal),
          discount_threshold: Number(settingsData.discount_threshold),
          discount_rate: Number(settingsData.discount_rate),
        }
      : DEFAULT_SETTINGS;

    // Deduplicate variant quantities from client payload
    const quantityByVariant = new Map<string, number>();
    for (const item of input.items) {
      quantityByVariant.set(
        item.variantId,
        (quantityByVariant.get(item.variantId) || 0) + item.quantity
      );
    }
    const variantIds = Array.from(quantityByVariant.keys());

    // Fetch authoritative prices & availability from Supabase (NEVER trust client prices!)
    const { data: variants, error: variantError } = await supabase
      .from('product_variants')
      .select(
        `
        id,
        sku,
        label,
        price,
        is_available,
        product_id,
        category_id,
        products ( id, name, is_active, flavors ( id, name ) ),
        categories ( id, name, is_active )
      `
      )
      .in('id', variantIds);

    if (variantError || !variants || variants.length !== variantIds.length) {
      return jsonResponse(
        400,
        { error: 'One or more selected items are no longer available.' },
        origin
      );
    }

    // Check finished product inventory where tracking is enabled
    const { data: inventoryRows } = await supabase
      .from('inventory')
      .select('id, variant_id, quantity, track_stock, name')
      .in('variant_id', variantIds);

    const inventoryByVariant = new Map(
      (inventoryRows || []).map((row) => [row.variant_id as string, row])
    );

    const verifiedItems: Array<{
      product_id: string;
      variant_id: string;
      product_name: string;
      category_name: string;
      flavor_name: string;
      sku: string;
      unit_price: number;
      quantity: number;
      line_total: number;
      inventoryRow?: { id: string; quantity: number; track_stock: boolean; name: string };
    }> = [];

    let rawSubtotal = 0;

    for (const variant of variants) {
      const product = variant.products as unknown as {
        id: string;
        name: string;
        is_active: boolean;
        flavors: { id: string; name: string } | null;
      } | null;
      const category = variant.categories as unknown as {
        id: string;
        name: string;
        is_active: boolean;
      } | null;

      if (!variant.is_available || !product?.is_active || !category?.is_active) {
        return jsonResponse(
          400,
          { error: `${product?.name || 'Selected item'} (${category?.name || ''}) is currently unavailable.` },
          origin
        );
      }

      const qty = quantityByVariant.get(variant.id) || 0;
      const unitPrice = Number(variant.price);
      const lineTotal = roundCurrency(unitPrice * qty);

      const invRow = inventoryByVariant.get(variant.id);
      if (invRow && invRow.track_stock && Number(invRow.quantity) < qty) {
        return jsonResponse(
          409,
          {
            error: `Insufficient stock for ${product.name} (${category.name}). Available: ${Number(invRow.quantity)}.`,
          },
          origin
        );
      }

      rawSubtotal += lineTotal;
      verifiedItems.push({
        product_id: product.id,
        variant_id: variant.id,
        product_name: product.name,
        category_name: category.name,
        flavor_name: product.flavors?.name || product.name,
        sku: variant.sku,
        unit_price: unitPrice,
        quantity: qty,
        line_total: lineTotal,
        inventoryRow: invRow
          ? {
              id: invRow.id as string,
              quantity: Number(invRow.quantity),
              track_stock: Boolean(invRow.track_stock),
              name: invRow.name as string,
            }
          : undefined,
      });
    }

    // Enforce minimum delivery subtotal strictly for delivery orders (pickup exempt)
    if (
      input.fulfillmentType === 'delivery' &&
      rawSubtotal < Number(settings.min_delivery_subtotal)
    ) {
      return jsonResponse(
        400,
        {
          error: `Delivery orders require a minimum subtotal of Rs. ${Number(settings.min_delivery_subtotal).toLocaleString('en-PK')}. Choose pickup or add more items.`,
        },
        origin
      );
    }

    const totals = computeOrderTotals({
      subtotal: rawSubtotal,
      fulfillmentType: input.fulfillmentType,
      settings,
    });

    // Upsert / create customer record
    let customerId: string | null = null;
    if (user) {
      const { data: existingCustomer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (existingCustomer) {
        customerId = existingCustomer.id;
        await supabase
          .from('customers')
          .update({
            full_name: input.customerName,
            phone: input.customerPhone,
            email: input.customerEmail || user.email || null,
            default_address: input.deliveryAddress || null,
            city: input.deliveryCity || null,
            postal_code: input.postalCode || null,
          })
          .eq('id', customerId);
      } else {
        const { data: newCustomer } = await supabase
          .from('customers')
          .insert({
            user_id: user.id,
            full_name: input.customerName,
            phone: input.customerPhone,
            email: input.customerEmail || user.email || null,
            default_address: input.deliveryAddress || null,
            city: input.deliveryCity || null,
            postal_code: input.postalCode || null,
          })
          .select('id')
          .single();
        customerId = newCustomer?.id || null;
      }
    } else {
      const { data: newCustomer } = await supabase
        .from('customers')
        .insert({
          user_id: null,
          full_name: input.customerName,
          phone: input.customerPhone,
          email: input.customerEmail || null,
          default_address: input.deliveryAddress || null,
          city: input.deliveryCity || null,
          postal_code: input.postalCode || null,
        })
        .select('id')
        .single();
      customerId = newCustomer?.id || null;
    }

    const orderNumber = generateOrderNumber();
    const paymentMethod =
      input.fulfillmentType === 'delivery' ? 'cash_on_delivery' : 'cash_on_pickup';

    const { data: createdOrder, error: orderError } = await supabase
      .from('orders')
      .insert({
        order_number: orderNumber,
        user_id: user?.id || null,
        customer_id: customerId,
        customer_name: input.customerName,
        customer_phone: input.customerPhone,
        customer_email: input.customerEmail || user?.email || null,
        fulfillment_type: input.fulfillmentType,
        delivery_address:
          input.fulfillmentType === 'delivery' ? input.deliveryAddress || null : null,
        delivery_city:
          input.fulfillmentType === 'delivery' ? input.deliveryCity || null : null,
        postal_code:
          input.fulfillmentType === 'delivery' ? input.postalCode || null : null,
        notes: input.notes || null,
        subtotal: totals.subtotal,
        discount_rate: totals.discountRate,
        discount_amount: totals.discountAmount,
        delivery_fee: totals.deliveryFee,
        total_amount: totals.totalAmount,
        payment_method: paymentMethod,
        payment_status: 'unpaid',
        order_status: 'pending',
      })
      .select('*')
      .single();

    if (orderError || !createdOrder) {
      throw new Error('Could not save order.');
    }

    const orderItemsPayload = verifiedItems.map((item) => ({
      order_id: createdOrder.id,
      product_id: item.product_id,
      variant_id: item.variant_id,
      product_name: item.product_name,
      category_name: item.category_name,
      flavor_name: item.flavor_name,
      sku: item.sku,
      unit_price: item.unit_price,
      quantity: item.quantity,
      line_total: item.line_total,
    }));

    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(orderItemsPayload);

    if (itemsError) {
      await supabase.from('orders').delete().eq('id', createdOrder.id);
      throw new Error('Could not save order line items.');
    }

    // Deduct finished product stock for tracked items and record inventory transactions
    for (const item of verifiedItems) {
      if (item.inventoryRow && item.inventoryRow.track_stock) {
        const nextQty = Math.max(0, roundCurrency(item.inventoryRow.quantity - item.quantity));
        await supabase
          .from('inventory')
          .update({ quantity: nextQty })
          .eq('id', item.inventoryRow.id);

        await supabase.from('inventory_transactions').insert({
          inventory_id: item.inventoryRow.id,
          transaction_type: 'sale',
          quantity_change: -item.quantity,
          quantity_after: nextQty,
          order_id: createdOrder.id,
          reason: `Order ${orderNumber}`,
          performed_by: user?.id || null,
        });
      }
    }

    return jsonResponse(
      201,
      {
        order: {
          ...createdOrder,
          items: orderItemsPayload,
        },
      },
      origin
    );
  } catch (err) {
    console.error('create-order error:', err);
    return jsonResponse(
      500,
      { error: 'Unable to process your order right now. Please try again.' },
      origin
    );
  }
};
