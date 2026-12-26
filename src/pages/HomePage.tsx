import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { STUDIO_IMAGES } from '../lib/defaultCatalog.ts';
import { formatRs } from '../lib/pricing.ts';
import { ProductCard } from '../components/ProductCard.tsx';
import { ProductImage } from '../components/ProductImage.tsx';

export function HomePage() {
  const { products, settings, loading } = useStore();

  return (
    <div>
      {/* Section 1: Editorial Split Hero featuring three ice cream cones */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:pt-14 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center gap-6">
            <p className="text-sm font-medium text-[#75472E]">
              Scoops · Tubs · Waffle Cones
            </p>
            <h1
              className="font-display font-bold text-[#2B1B14] leading-[1.08] tracking-tight"
              style={{ fontSize: 'clamp(2.5rem, 4.6vw, 4.15rem)' }}
            >
              A Little Scoop of Happiness!
            </h1>
            <p className="text-base text-[#2B1B14]/75 leading-relaxed max-w-xl">
              Rich, small-batch ice cream crafted around five signature flavors—Mango
              Masti, Choco Dhamaka, Pista Nawab, Strawberry Swirl, and Rabri Rani—served
              fresh as scoops, shareable tubs, or crisp golden cones.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-medium rounded-lg bg-[#75472E] text-[#FDFBF7] hover:bg-[#5E3824] transition-colors whitespace-nowrap"
              >
                Shop Flavors
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/track"
                className="text-sm font-medium text-[#2B1B14]/80 hover:text-[#2B1B14] underline underline-offset-8 decoration-[#2B1B14]/25 hover:decoration-[#75472E] transition-colors whitespace-nowrap py-2"
              >
                Track an order
              </Link>
            </div>

            {/* Subtle Flavor Palette Swatch Legend */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-6 border-t border-[#2B1B14]/10 text-xs text-[#2B1B14]/70">
              {[
                { name: 'Mango Masti', color: '#C99432' },
                { name: 'Pistachio', color: '#D5D66B' },
                { name: 'Strawberry', color: '#F3A4B9' },
                { name: 'Vanilla Rabri', color: '#F2D4A0' },
                { name: 'Chocolate', color: '#75472E' },
              ].map((s) => (
                <span key={s.name} className="inline-flex items-center gap-2 whitespace-nowrap">
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-[#2B1B14]/15"
                    style={{ backgroundColor: s.color }}
                    aria-hidden="true"
                  />
                  {s.name}
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full rounded-2xl overflow-hidden shadow-[0_24px_50px_-24px_rgba(43,27,20,0.28)] border border-[#2B1B14]/8">
              <ProductImage
                src={STUDIO_IMAGES.heroThreeCones}
                alt="Three signature Creamy Studio waffle cones: Golden Mango, Pistachio, and Strawberry"
                aspectClass="aspect-[4/3] lg:aspect-auto lg:h-full"
                accentHex="#F2D4A0"
              />
            </div>
          </div>
        </div>

        {/* Full-width 4-column Key Terms Strip below hero split */}
        <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 border-t border-b border-[#2B1B14]/10 divide-y lg:divide-y-0 lg:divide-x divide-[#2B1B14]/10">
          <div className="py-5 px-4 lg:pl-0">
            <p className="text-xs text-[#75472E]/80">Starting price</p>
            <p className="font-display text-2xl font-semibold text-[#2B1B14] tabular-nums mt-1">
              Rs. 500
            </p>
          </div>
          <div className="py-5 px-4">
            <p className="text-xs text-[#75472E]/80">Order discount</p>
            <p className="font-display text-2xl font-semibold text-[#2B1B14] tabular-nums mt-1">
              {Math.round(settings.discount_rate * 100)}% over {formatRs(settings.discount_threshold)}
            </p>
          </div>
          <div className="py-5 px-4">
            <p className="text-xs text-[#75472E]/80">Delivery minimum</p>
            <p className="font-display text-2xl font-semibold text-[#2B1B14] tabular-nums mt-1">
              {formatRs(settings.min_delivery_subtotal)}
            </p>
          </div>
          <div className="py-5 px-4 lg:pr-0">
            <p className="text-xs text-[#75472E]/80">Pickup orders</p>
            <p className="font-display text-2xl font-semibold text-[#2B1B14] mt-1">
              No minimum
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: Signature Flavors Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-sm font-medium text-[#75472E]">Our Menu</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#2B1B14] mt-1">
              Five Signature Flavors
            </h2>
          </div>
          <Link
            to="/shop"
            className="text-sm font-medium text-[#75472E] hover:text-[#2B1B14] underline underline-offset-8 decoration-[#C99432] whitespace-nowrap"
          >
            Filter by Scoops, Tubs & Cones
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-96 rounded-xl bg-[#F7F2E9] animate-pulse border border-[#2B1B14]/8"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Section 3: Craft & How Ordering Works */}
      <section className="bg-[#F7F2E9] border-t border-b border-[#2B1B14]/10 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-medium text-[#75472E]">How to order</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#2B1B14] mt-1">
              Simple ordering, transparent pricing
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 border-t border-[#2B1B14]/10 pt-10">
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#75472E] tabular-nums">01</p>
              <h3 className="font-display text-xl font-semibold text-[#2B1B14]">
                Pick flavor & format
              </h3>
              <p className="text-sm text-[#2B1B14]/70 leading-relaxed">
                Choose any signature flavor as a Scoop, Tub, or Cone with live pricing
                synced directly from the studio catalog.
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#75472E] tabular-nums">02</p>
              <h3 className="font-display text-xl font-semibold text-[#2B1B14]">
                Automatic order savings
              </h3>
              <p className="text-sm text-[#2B1B14]/70 leading-relaxed">
                Orders with a subtotal strictly greater than {formatRs(settings.discount_threshold)}{' '}
                automatically receive {Math.round(settings.discount_rate * 100)}% off, verified on the server.
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#75472E] tabular-nums">03</p>
              <h3 className="font-display text-xl font-semibold text-[#2B1B14]">
                Pay cash on delivery or pickup
              </h3>
              <p className="text-sm text-[#2B1B14]/70 leading-relaxed">
                Delivery orders require a {formatRs(settings.min_delivery_subtotal)} minimum
                subtotal. Pickup orders have no minimum requirement.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
