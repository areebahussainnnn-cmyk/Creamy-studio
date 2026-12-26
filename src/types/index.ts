export type UserRole = 'customer' | 'admin';
export type FulfillmentType = 'delivery' | 'pickup';
export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready_for_pickup'
  | 'out_for_delivery'
  | 'completed'
  | 'cancelled';
export type PaymentMethod = 'cash_on_delivery' | 'cash_on_pickup';
export type PaymentStatus = 'unpaid' | 'paid' | 'refunded' | 'failed';
export type InventoryItemType = 'finished_product' | 'ingredient' | 'packaging';
export type InventoryTxType = 'restock' | 'sale' | 'adjustment' | 'waste' | 'return';

export interface Profile {
  id: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface CustomerRecord {
  id: string;
  user_id: string | null;
  full_name: string;
  email: string | null;
  phone: string;
  default_address: string | null;
  city: string | null;
  postal_code: string | null;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  display_order: number;
  is_active: boolean;
}

export interface Flavor {
  id: string;
  name: string;
  slug: string;
  description: string;
  tasting_notes: string;
  accent_hex: string;
  base_price: number;
  image_url: string | null;
  display_order: number;
  is_active: boolean;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  category_id: string;
  sku: string;
  label: string;
  unit_description: string;
  price: number;
  is_available: boolean;
  display_order: number;
  category?: Category;
}

export interface Product {
  id: string;
  flavor_id: string;
  name: string;
  slug: string;
  short_description: string;
  description: string;
  image_url: string | null;
  is_featured: boolean;
  is_active: boolean;
  flavor?: Flavor;
  variants: ProductVariant[];
}

export interface BusinessSettings {
  id: number;
  store_name: string;
  tagline: string;
  currency: string;
  currency_symbol: string;
  delivery_fee: number;
  min_delivery_subtotal: number;
  discount_enabled: boolean;
  discount_threshold: number;
  discount_rate: number;
  contact_phone: string | null;
  contact_email: string | null;
  store_address: string | null;
  pickup_hours: string | null;
  updated_at?: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  variant_id: string | null;
  product_name: string;
  category_name: string;
  flavor_name: string;
  sku: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface OrderRecord {
  id: string;
  order_number: string;
  user_id: string | null;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  fulfillment_type: FulfillmentType;
  delivery_address: string | null;
  delivery_city: string | null;
  postal_code: string | null;
  notes: string | null;
  subtotal: number;
  discount_rate: number;
  discount_amount: number;
  delivery_fee: number;
  total_amount: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
  items?: OrderItem[];
}

export interface InventoryItem {
  id: string;
  item_type: InventoryItemType;
  variant_id: string | null;
  sku: string | null;
  name: string;
  unit: string;
  quantity: number;
  reorder_level: number;
  track_stock: boolean;
  notes: string | null;
  updated_at: string;
}

export interface InventoryTransaction {
  id: string;
  inventory_id: string;
  transaction_type: InventoryTxType;
  quantity_change: number;
  quantity_after: number;
  order_id: string | null;
  reason: string;
  performed_by: string | null;
  created_at: string;
  inventory?: { name: string; unit: string; item_type: InventoryItemType };
}

export interface CartItem {
  variantId: string;
  productId: string;
  productSlug: string;
  productName: string;
  flavorName: string;
  categoryName: string;
  sku: string;
  unitPrice: number;
  imageUrl: string | null;
  accentHex: string;
  quantity: number;
}

export interface AdminReportResponse {
  rangeDays: number;
  summary: {
    totalRevenue: number;
    grossSubtotal: number;
    totalDiscounts: number;
    totalDeliveryFees: number;
    totalOrders: number;
    activeOrders: number;
    discountedOrderCount: number;
    avgOrderValue: number;
    totalCustomers: number;
    lowStockCount: number;
  };
  statusCounts: Record<string, number>;
  flavorBreakdown: Array<{ name: string; units: number; revenue: number }>;
  categoryBreakdown: Array<{ name: string; units: number; revenue: number }>;
  dailyTrend: Array<{ date: string; orders: number; revenue: number }>;
  lowStockItems: InventoryItem[];
}
