import type { BusinessSettings, FulfillmentType, OrderStatus, PaymentStatus } from '../types/index.ts';

export const DEFAULT_BUSINESS_SETTINGS: BusinessSettings = {
  id: 1,
  store_name: 'Creamy Studio',
  tagline: 'A Little Scoop of Happiness!',
  currency: 'PKR',
  currency_symbol: 'Rs.',
  delivery_fee: 0,
  min_delivery_subtotal: 250,
  discount_enabled: true,
  discount_threshold: 5000,
  discount_rate: 0.1,
  contact_phone: null,
  contact_email: null,
  store_address: null,
  pickup_hours: 'Daily 12:00 PM – 11:00 PM',
};

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatRs(amount: number, symbol = 'Rs.'): string {
  const num = Number.isFinite(amount) ? amount : 0;
  return `${symbol} ${num.toLocaleString('en-PK', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export interface OrderPricingSummary {
  subtotal: number;
  qualifiesForDiscount: boolean;
  amountNeededForDiscount: number;
  discountRate: number;
  discountAmount: number;
  deliveryAllowed: boolean;
  amountNeededForDelivery: number;
  deliveryFee: number;
  totalAmount: number;
}

/**
 * Mirrors server-side pricing rules in netlify/functions/_shared/supabase.ts:
 * - Discount applies strictly when subtotal > discount_threshold (e.g., > Rs. 5,000; exactly Rs. 5,000 gets Rs. 0 discount).
 * - Delivery minimum applies only to delivery orders (default Rs. 250); pickup orders have no minimum.
 * - Final total = subtotal - discount + delivery fee.
 */
export function calculateOrderPricing(
  rawSubtotal: number,
  fulfillmentType: FulfillmentType,
  settings: BusinessSettings = DEFAULT_BUSINESS_SETTINGS
): OrderPricingSummary {
  const subtotal = roundCurrency(Math.max(0, rawSubtotal));
  const threshold = Number(settings.discount_threshold);
  const configuredRate = Number(settings.discount_rate);
  const minDelivery = Number(settings.min_delivery_subtotal);

  const qualifiesForDiscount =
    Boolean(settings.discount_enabled) && subtotal > threshold;

  const amountNeededForDiscount = qualifiesForDiscount
    ? 0
    : roundCurrency(threshold - subtotal + 1);

  const discountRate = qualifiesForDiscount ? configuredRate : 0;
  const discountAmount = qualifiesForDiscount
    ? roundCurrency(subtotal * configuredRate)
    : 0;

  const deliveryAllowed =
    fulfillmentType === 'pickup' || subtotal >= minDelivery;

  const amountNeededForDelivery =
    fulfillmentType === 'delivery' && subtotal < minDelivery
      ? roundCurrency(minDelivery - subtotal)
      : 0;

  const deliveryFee =
    fulfillmentType === 'delivery'
      ? roundCurrency(Number(settings.delivery_fee || 0))
      : 0;

  const totalAmount = roundCurrency(subtotal - discountAmount + deliveryFee);

  return {
    subtotal,
    qualifiesForDiscount,
    amountNeededForDiscount,
    discountRate,
    discountAmount,
    deliveryAllowed,
    amountNeededForDelivery,
    deliveryFee,
    totalAmount,
  };
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pending confirmation',
  confirmed: 'Confirmed',
  preparing: 'Being crafted',
  ready_for_pickup: 'Ready for pickup',
  out_for_delivery: 'Out for delivery',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  unpaid: 'Unpaid (Cash due)',
  paid: 'Paid',
  refunded: 'Refunded',
  failed: 'Failed',
};

export const ORDER_STATUS_STYLES: Record<OrderStatus, string> = {
  pending: 'text-[#8B5D16]',
  confirmed: 'text-[#2B4C7E]',
  preparing: 'text-[#75472E]',
  ready_for_pickup: 'text-[#3F6212]',
  out_for_delivery: 'text-[#9D174D]',
  completed: 'text-[#166534]',
  cancelled: 'text-[#991B1B]',
};

export function sanitizeImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
    return null;
  } catch {
    return null;
  }
}
