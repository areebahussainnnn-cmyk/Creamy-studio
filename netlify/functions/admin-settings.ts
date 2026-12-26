import type { Context } from '@netlify/functions';
import { z } from 'zod';
import {
  getServiceClient,
  jsonResponse,
  optionsResponse,
  requireAdmin,
  roundCurrency,
} from './_shared/supabase.ts';

const settingsSchema = z.object({
  storeName: z.string().trim().min(2).max(120).optional(),
  tagline: z.string().trim().max(160).optional(),
  deliveryFee: z.number().min(0).max(50000).optional(),
  minDeliverySubtotal: z.number().min(0).max(100000).optional(),
  discountEnabled: z.boolean().optional(),
  discountThreshold: z.number().min(0).max(500000).optional(),
  discountRate: z.number().min(0).max(0.9).optional(),
  contactPhone: z.string().trim().max(40).optional().or(z.literal('')),
  contactEmail: z.string().trim().email().optional().or(z.literal('')),
  storeAddress: z.string().trim().max(300).optional().or(z.literal('')),
  pickupHours: z.string().trim().max(120).optional().or(z.literal('')),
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

  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse(
      400,
      { error: parsed.error.issues[0]?.message || 'Invalid business settings.' },
      origin
    );
  }

  try {
    const supabase = getServiceClient();
    const auth = await requireAdmin(req, supabase);
    if (!auth.ok) {
      return jsonResponse(auth.status, { error: auth.message }, origin);
    }

    const d = parsed.data;
    const updates: Record<string, unknown> = {};
    if (d.storeName !== undefined) updates.store_name = d.storeName;
    if (d.tagline !== undefined) updates.tagline = d.tagline;
    if (d.deliveryFee !== undefined) updates.delivery_fee = roundCurrency(d.deliveryFee);
    if (d.minDeliverySubtotal !== undefined)
      updates.min_delivery_subtotal = roundCurrency(d.minDeliverySubtotal);
    if (d.discountEnabled !== undefined) updates.discount_enabled = d.discountEnabled;
    if (d.discountThreshold !== undefined)
      updates.discount_threshold = roundCurrency(d.discountThreshold);
    if (d.discountRate !== undefined) updates.discount_rate = d.discountRate;
    if (d.contactPhone !== undefined) updates.contact_phone = d.contactPhone || null;
    if (d.contactEmail !== undefined) updates.contact_email = d.contactEmail || null;
    if (d.storeAddress !== undefined) updates.store_address = d.storeAddress || null;
    if (d.pickupHours !== undefined) updates.pickup_hours = d.pickupHours || null;

    const { data: updated, error } = await supabase
      .from('business_settings')
      .update(updates)
      .eq('id', 1)
      .select('*')
      .single();

    if (error || !updated) {
      throw new Error('Failed to save settings.');
    }

    return jsonResponse(200, { settings: updated }, origin);
  } catch (err) {
    console.error('admin-settings error:', err);
    return jsonResponse(500, { error: 'Unable to update business settings.' }, origin);
  }
};
