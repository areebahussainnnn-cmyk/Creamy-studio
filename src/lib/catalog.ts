import { supabase, isSupabaseConfigured } from './supabase.ts';
import {
  FLAVOR_IMAGE_BY_SLUG,
  LOCAL_CATEGORIES,
  LOCAL_FLAVORS,
  LOCAL_PRODUCTS,
} from './defaultCatalog.ts';
import { DEFAULT_BUSINESS_SETTINGS } from './pricing.ts';
import type { BusinessSettings, Category, Flavor, Product } from '../types/index.ts';

export interface CatalogData {
  products: Product[];
  categories: Category[];
  flavors: Flavor[];
  settings: BusinessSettings;
  source: 'supabase' | 'preview';
}

export async function fetchCatalogData(): Promise<CatalogData> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      products: LOCAL_PRODUCTS,
      categories: LOCAL_CATEGORIES,
      flavors: LOCAL_FLAVORS,
      settings: DEFAULT_BUSINESS_SETTINGS,
      source: 'preview',
    };
  }

  try {
    const [categoriesRes, flavorsRes, productsRes, settingsRes] = await Promise.all([
      supabase
        .from('categories')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true }),
      supabase
        .from('flavors')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true }),
      supabase
        .from('products')
        .select(
          `
          *,
          flavor:flavors (*),
          variants:product_variants (
            *,
            category:categories (*)
          )
        `
        )
        .eq('is_active', true)
        .order('name', { ascending: true }),
      supabase.from('business_settings').select('*').eq('id', 1).maybeSingle(),
    ]);

    if (categoriesRes.error || flavorsRes.error || productsRes.error) {
      throw new Error('Failed to load catalog from database.');
    }

    const flavors = (flavorsRes.data || []).map((f) => ({
      ...f,
      base_price: Number(f.base_price),
      image_url: f.image_url || FLAVOR_IMAGE_BY_SLUG[f.slug] || null,
    })) as Flavor[];

    const categories = (categoriesRes.data || []) as Category[];

    const products = (productsRes.data || []).map((p) => {
      const flavor = p.flavor
        ? {
            ...p.flavor,
            base_price: Number(p.flavor.base_price),
            image_url: p.flavor.image_url || FLAVOR_IMAGE_BY_SLUG[p.flavor.slug] || null,
          }
        : undefined;
      const variants = (p.variants || [])
        .map((v: Record<string, unknown>) => ({
          ...v,
          price: Number(v.price),
        }))
        .sort(
          (a: { display_order?: number }, b: { display_order?: number }) =>
            (a.display_order || 0) - (b.display_order || 0)
        );
      return {
        ...p,
        image_url: p.image_url || flavor?.image_url || FLAVOR_IMAGE_BY_SLUG[p.slug] || null,
        flavor,
        variants,
      };
    }) as Product[];

    const settings: BusinessSettings = settingsRes.data
      ? {
          ...DEFAULT_BUSINESS_SETTINGS,
          ...settingsRes.data,
          delivery_fee: Number(settingsRes.data.delivery_fee),
          min_delivery_subtotal: Number(settingsRes.data.min_delivery_subtotal),
          discount_threshold: Number(settingsRes.data.discount_threshold),
          discount_rate: Number(settingsRes.data.discount_rate),
        }
      : DEFAULT_BUSINESS_SETTINGS;

    if (products.length === 0) {
      return {
        products: LOCAL_PRODUCTS,
        categories: categories.length > 0 ? categories : LOCAL_CATEGORIES,
        flavors: flavors.length > 0 ? flavors : LOCAL_FLAVORS,
        settings,
        source: 'preview',
      };
    }

    return { products, categories, flavors, settings, source: 'supabase' };
  } catch (err) {
    console.error('Catalog fetch failed:', err);
    return {
      products: LOCAL_PRODUCTS,
      categories: LOCAL_CATEGORIES,
      flavors: LOCAL_FLAVORS,
      settings: DEFAULT_BUSINESS_SETTINGS,
      source: 'preview',
    };
  }
}
