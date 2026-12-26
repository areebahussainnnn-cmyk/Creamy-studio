import type { Category, Flavor, Product } from '../types/index.ts';

/**
 * Generated studio photography bundled in src/assets/images/
 */
export const STUDIO_IMAGES = {
  heroThreeCones: '/src/assets/images/hero_three_cones_1798116443439.jpg',
  mangoMasti: '/src/assets/images/flavor_mango_masti_1798116443809.jpg',
  chocoDhamaka: '/src/assets/images/flavor_choco_dhamaka_1798116442626.jpg',
  pistaNawab: '/src/assets/images/flavor_pista_nawab_1798116444475.jpg',
  strawberrySwirl: '/src/assets/images/flavor_strawberry_swirl_1798116444635.jpg',
  rabriRani: '/src/assets/images/flavor_rabri_rani_1798116445220.jpg',
} as const;

export const FLAVOR_IMAGE_BY_SLUG: Record<string, string> = {
  'mango-masti': STUDIO_IMAGES.mangoMasti,
  'choco-dhamaka': STUDIO_IMAGES.chocoDhamaka,
  'pista-nawab': STUDIO_IMAGES.pistaNawab,
  'strawberry-swirl': STUDIO_IMAGES.strawberrySwirl,
  'rabri-rani': STUDIO_IMAGES.rabriRani,
};

export const LOCAL_CATEGORIES: Category[] = [
  {
    id: '00000000-0000-4000-8000-000000000101',
    name: 'Scoops',
    slug: 'scoops',
    description: 'Hand-scooped single servings served chilled in studio cups.',
    display_order: 1,
    is_active: true,
  },
  {
    id: '00000000-0000-4000-8000-000000000102',
    name: 'Tubs',
    slug: 'tubs',
    description: 'Shareable studio tubs crafted for gatherings and home freezers.',
    display_order: 2,
    is_active: true,
  },
  {
    id: '00000000-0000-4000-8000-000000000103',
    name: 'Cones',
    slug: 'cones',
    description: 'Freshly dipped servings in crisp golden waffle cones.',
    display_order: 3,
    is_active: true,
  },
];

export const LOCAL_FLAVORS: Flavor[] = [
  {
    id: '00000000-0000-4000-8000-000000000201',
    name: 'Mango Masti',
    slug: 'mango-masti',
    description: 'Sun-ripened golden mango blended into silky sweet cream.',
    tasting_notes: 'Tropical mango · Velvety cream · Clean finish',
    accent_hex: '#C99432',
    base_price: 500,
    image_url: STUDIO_IMAGES.mangoMasti,
    display_order: 1,
    is_active: true,
  },
  {
    id: '00000000-0000-4000-8000-000000000202',
    name: 'Choco Dhamaka',
    slug: 'choco-dhamaka',
    description: 'Rich dark cocoa cream folded with glossy fudge ribbons and cacao nibs.',
    tasting_notes: 'Dark cocoa · Fudge swirl · Subtle roast',
    accent_hex: '#75472E',
    base_price: 500,
    image_url: STUDIO_IMAGES.chocoDhamaka,
    display_order: 2,
    is_active: true,
  },
  {
    id: '00000000-0000-4000-8000-000000000203',
    name: 'Pista Nawab',
    slug: 'pista-nawab',
    description: 'Slow-steeped roasted pistachio cream finished with crushed green nuts.',
    tasting_notes: 'Toasted pistachio · Silky dairy · Nutty crunch',
    accent_hex: '#D5D66B',
    base_price: 600,
    image_url: STUDIO_IMAGES.pistaNawab,
    display_order: 3,
    is_active: true,
  },
  {
    id: '00000000-0000-4000-8000-000000000204',
    name: 'Strawberry Swirl',
    slug: 'strawberry-swirl',
    description: 'Pastel strawberry cream marbled with bright berry compote ribbons.',
    tasting_notes: 'Fresh berry · Tangy swirl · Soft cream',
    accent_hex: '#F3A4B9',
    base_price: 650,
    image_url: STUDIO_IMAGES.strawberrySwirl,
    display_order: 4,
    is_active: true,
  },
  {
    id: '00000000-0000-4000-8000-000000000205',
    name: 'Rabri Rani',
    slug: 'rabri-rani',
    description: 'Traditional reduced-milk rabri infused with saffron strands and green cardamom.',
    tasting_notes: 'Reduced milk · Saffron · Cardamom & almond',
    accent_hex: '#F2D4A0',
    base_price: 700,
    image_url: STUDIO_IMAGES.rabriRani,
    display_order: 5,
    is_active: true,
  },
];

/**
 * Default catalog matching confirmed Creamy Studio base prices.
 * When Supabase is connected, live database products & variant prices always take precedence.
 */
export const LOCAL_PRODUCTS: Product[] = LOCAL_FLAVORS.map((flavor, idx) => {
  const productId = `00000000-0000-4000-8000-00000000030${idx + 1}`;
  return {
    id: productId,
    flavor_id: flavor.id,
    name: flavor.name,
    slug: flavor.slug,
    short_description: flavor.description,
    description: `${flavor.description} Hand-crafted in small batches and available in Scoops, Tubs, and Cones.`,
    image_url: flavor.image_url,
    is_featured: true,
    is_active: true,
    flavor,
    variants: LOCAL_CATEGORIES.map((category, cIdx) => ({
      id: `00000000-0000-4000-8000-00000000${idx + 1}0${cIdx + 1}`,
      product_id: productId,
      category_id: category.id,
      sku: `${flavor.slug.replace(/-/g, '_').toUpperCase()}_${category.slug.toUpperCase()}`,
      label: category.name,
      unit_description:
        category.slug === 'scoops'
          ? 'Single studio serving'
          : category.slug === 'tubs'
          ? 'Shareable studio tub'
          : 'Crisp waffle cone',
      price: flavor.base_price,
      is_available: true,
      display_order: category.display_order,
      category,
    })),
  };
});
