import type { Context } from '@netlify/functions';
import { z } from 'zod';
import {
  getServiceClient,
  jsonResponse,
  optionsResponse,
  requireAdmin,
  roundCurrency,
} from './_shared/supabase.ts';

const adjustSchema = z.object({
  action: z.literal('adjust'),
  inventoryId: z.string().uuid(),
  transactionType: z.enum(['restock', 'adjustment', 'waste', 'return']),
  quantityDelta: z.number().finite().refine((v) => v !== 0, 'Adjustment cannot be zero.'),
  reorderLevel: z.number().min(0).optional(),
  trackStock: z.boolean().optional(),
  reason: z.string().trim().min(2).max(200),
});

const createItemSchema = z.object({
  action: z.literal('create'),
  itemType: z.enum(['finished_product', 'ingredient', 'packaging']),
  name: z.string().trim().min(2).max(120),
  sku: z.string().trim().max(60).optional().or(z.literal('')),
  unit: z.string().trim().min(1).max(30),
  quantity: z.number().min(0),
  reorderLevel: z.number().min(0),
  trackStock: z.boolean().default(true),
  notes: z.string().trim().max(300).optional().or(z.literal('')),
});

const payloadSchema = z.discriminatedUnion('action', [adjustSchema, createItemSchema]);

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

  const parsed = payloadSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse(
      400,
      { error: parsed.error.issues[0]?.message || 'Invalid inventory request.' },
      origin
    );
  }

  try {
    const supabase = getServiceClient();
    const auth = await requireAdmin(req, supabase);
    if (!auth.ok) {
      return jsonResponse(auth.status, { error: auth.message }, origin);
    }

    const input = parsed.data;
    if (input.action === 'create') {
      const { data: created, error } = await supabase
        .from('inventory')
        .insert({
          item_type: input.itemType,
          name: input.name,
          sku: input.sku || null,
          unit: input.unit,
          quantity: roundCurrency(input.quantity),
          reorder_level: roundCurrency(input.reorderLevel),
          track_stock: input.trackStock,
          notes: input.notes || null,
        })
        .select('*')
        .single();

      if (error || !created) {
        return jsonResponse(400, { error: error?.message || 'Could not create inventory item.' }, origin);
      }

      if (input.quantity > 0) {
        await supabase.from('inventory_transactions').insert({
          inventory_id: created.id,
          transaction_type: 'restock',
          quantity_change: roundCurrency(input.quantity),
          quantity_after: roundCurrency(input.quantity),
          reason: 'Opening stock entry',
          performed_by: auth.user.id,
        });
      }

      return jsonResponse(201, { item: created }, origin);
    }

    // Adjust existing item
    const { data: current, error: fetchError } = await supabase
      .from('inventory')
      .select('*')
      .eq('id', input.inventoryId)
      .maybeSingle();

    if (fetchError || !current) {
      return jsonResponse(404, { error: 'Inventory item not found.' }, origin);
    }

    const nextQty = roundCurrency(Number(current.quantity) + input.quantityDelta);
    if (nextQty < 0) {
      return jsonResponse(
        400,
        { error: `Adjustment would reduce stock below zero (current: ${Number(current.quantity)}).` },
        origin
      );
    }

    const updates: Record<string, unknown> = { quantity: nextQty };
    if (input.reorderLevel !== undefined) updates.reorder_level = roundCurrency(input.reorderLevel);
    if (input.trackStock !== undefined) updates.track_stock = input.trackStock;

    const { data: updated, error: updateError } = await supabase
      .from('inventory')
      .update(updates)
      .eq('id', input.inventoryId)
      .select('*')
      .single();

    if (updateError || !updated) {
      throw new Error('Could not update inventory.');
    }

    await supabase.from('inventory_transactions').insert({
      inventory_id: updated.id,
      transaction_type: input.transactionType,
      quantity_change: roundCurrency(input.quantityDelta),
      quantity_after: nextQty,
      reason: input.reason,
      performed_by: auth.user.id,
    });

    return jsonResponse(200, { item: updated }, origin);
  } catch (err) {
    console.error('admin-inventory error:', err);
    return jsonResponse(500, { error: 'Unable to update inventory.' }, origin);
  }
};
