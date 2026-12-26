-- Creamy Studio — Initial Catalog Seed
-- Categories: Scoops, Tubs, Cones
-- Flavors: Mango Masti (500), Choco Dhamaka (500), Pista Nawab (600), Strawberry Swirl (650), Rabri Rani (700)
-- Variant prices start at the confirmed base price; admins configure individual category variant prices in /admin/products.
-- No invented ingredient quantities or recipes are seeded.

INSERT INTO public.business_settings (
  id,
  store_name,
  tagline,
  currency,
  currency_symbol,
  delivery_fee,
  min_delivery_subtotal,
  discount_enabled,
  discount_threshold,
  discount_rate,
  store_address,
  pickup_hours
)
VALUES (
  1,
  'Creamy Studio',
  'A Little Scoop of Happiness!',
  'PKR',
  'Rs.',
  0,
  250,
  TRUE,
  5000,
  0.10,
  '',
  'Daily 12:00 PM – 11:00 PM'
)
ON CONFLICT (id) DO NOTHING;

-- Categories
INSERT INTO public.categories (name, slug, description, display_order)
VALUES
  ('Scoops', 'scoops', 'Hand-scooped single servings served chilled in studio cups.', 1),
  ('Tubs', 'tubs', 'Shareable studio tubs crafted for gatherings and home freezers.', 2),
  ('Cones', 'cones', 'Freshly dipped servings in crisp golden waffle cones.', 3)
ON CONFLICT (slug) DO NOTHING;

-- Flavors (exact base prices from specification)
INSERT INTO public.flavors (name, slug, description, tasting_notes, accent_hex, base_price, display_order)
VALUES
  ('Mango Masti', 'mango-masti', 'Sun-ripened Alphonso-style golden mango blended into silky sweet cream.', 'Tropical mango · Velvety cream · Clean finish', '#C99432', 500, 1),
  ('Choco Dhamaka', 'choco-dhamaka', 'Rich dark cocoa cream folded with glossy fudge ribbons and cacao nibs.', 'Dark cocoa · Fudge swirl · Subtle roast', '#75472E', 500, 2),
  ('Pista Nawab', 'pista-nawab', 'Slow-steeped roasted pistachio cream finished with crushed green nuts.', 'Toasted pistachio · Silky dairy · Nutty crunch', '#D5D66B', 600, 3),
  ('Strawberry Swirl', 'strawberry-swirl', 'Pastel strawberry cream marbled with bright berry compote ribbons.', 'Fresh berry · Tangy swirl · Soft cream', '#F3A4B9', 650, 4),
  ('Rabri Rani', 'rabri-rani', 'Traditional reduced-milk rabri infused with saffron strands and green cardamom.', 'Reduced milk · Saffron · Cardamom & almond', '#F2D4A0', 700, 5)
ON CONFLICT (slug) DO NOTHING;

-- Products (one showcase product per signature flavor)
INSERT INTO public.products (flavor_id, name, slug, short_description, description, is_featured, is_active)
SELECT
  f.id,
  f.name,
  f.slug,
  f.description,
  f.description || ' Available as Scoops, Tubs, and Cones.',
  TRUE,
  TRUE
FROM public.flavors f
ON CONFLICT (slug) DO NOTHING;

-- Product Variants: every flavor x category starts at confirmed flavor base_price.
-- Administrators can adjust each individual variant price from /admin/products.
INSERT INTO public.product_variants (product_id, category_id, sku, label, unit_description, price, display_order)
SELECT
  p.id,
  c.id,
  upper(replace(p.slug, '-', '_')) || '_' || upper(c.slug),
  c.name,
  CASE c.slug
    WHEN 'scoops' THEN 'Single studio serving'
    WHEN 'tubs' THEN 'Shareable tub (configure size & price in Admin)'
    WHEN 'cones' THEN 'Crisp waffle cone (configure price in Admin)'
  END,
  f.base_price,
  c.display_order
FROM public.products p
JOIN public.flavors f ON f.id = p.flavor_id
CROSS JOIN public.categories c
ON CONFLICT (sku) DO NOTHING;

-- Finished product inventory placeholders (tracking disabled until admin enters actual stock)
INSERT INTO public.inventory (item_type, variant_id, sku, name, unit, quantity, reorder_level, track_stock, notes)
SELECT
  'finished_product'::public.inventory_item_type,
  pv.id,
  pv.sku,
  p.name || ' — ' || c.name,
  'units',
  0,
  10,
  FALSE,
  'Enter opening stock count and enable tracking to deduct on order.'
FROM public.product_variants pv
JOIN public.products p ON p.id = pv.product_id
JOIN public.categories c ON c.id = pv.category_id
ON CONFLICT (sku) DO NOTHING;
