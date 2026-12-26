import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../context/CartContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { CartDrawer } from './CartDrawer.tsx';
import { formatRs } from '../lib/pricing.ts';

export function StoreLayout() {
  const { itemCount, setDrawerOpen } = useCart();
  const { isAdmin, user } = useAuth();
  const { settings } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors hover:text-[#2B1B14] ${
      isActive
        ? 'text-[#2B1B14] underline underline-offset-8 decoration-[#C99432] decoration-2'
        : 'text-[#2B1B14]/70'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#FDFBF7] text-[#2B1B14]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#FDFBF7]/95 backdrop-blur-md border-b border-[#2B1B14]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand wordmark */}
          <Link
            to="/"
            className="font-display text-2xl font-bold tracking-tight text-[#2B1B14] whitespace-nowrap shrink-0"
          >
            Creamy Studio
          </Link>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            className="hidden md:flex items-center gap-7"
            aria-label="Primary navigation"
          >
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/shop" className={navLinkClass}>
              Shop
            </NavLink>
            <NavLink to="/track" className={navLinkClass}>
              Track Order
            </NavLink>
            <NavLink to={user ? '/account' : '/login'} className={navLinkClass}>
              {user ? 'Account' : 'Sign In'}
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                Admin
              </NavLink>
            )}
          </nav>

          {/* Zone 3: 1 primary action (Cart bag) + mobile drawer toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-[#75472E] text-[#FDFBF7] hover:bg-[#5E3824] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="tabular-nums">Bag ({itemCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden w-11 h-11 inline-flex items-center justify-center rounded-lg text-[#2B1B14] hover:bg-[#F7F2E9] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <nav
            className="md:hidden border-t border-[#2B1B14]/10 bg-[#FDFBF7] px-4 py-4 flex flex-col gap-1"
            aria-label="Mobile navigation"
          >
            {[
              { to: '/', label: 'Home' },
              { to: '/shop', label: 'Shop' },
              { to: '/cart', label: 'Cart' },
              { to: '/track', label: 'Track Order' },
              { to: user ? '/account' : '/login', label: user ? 'Account' : 'Sign In' },
              ...(isAdmin ? [{ to: '/admin', label: 'Admin Dashboard' }] : []),
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-3 text-sm font-medium rounded-lg text-[#2B1B14]/85 hover:bg-[#F7F2E9]"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[#2B1B14]/10 bg-[#F7F2E9] mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-3 gap-10">
          <div className="space-y-3">
            <p className="font-display text-2xl font-bold text-[#2B1B14]">
              Creamy Studio
            </p>
            <p className="text-sm text-[#75472E] font-medium">
              {settings.tagline}
            </p>
            <p className="text-sm text-[#2B1B14]/65 max-w-xs leading-relaxed">
              Small-batch scoops, shareable tubs, and crisp waffle cones crafted
              in five signature flavors.
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-semibold text-[#2B1B14]">Explore</p>
            <ul className="space-y-2 text-sm text-[#2B1B14]/70">
              <li>
                <Link to="/shop" className="hover:text-[#2B1B14]">
                  Shop all flavors
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-[#2B1B14]">
                  Shopping cart
                </Link>
              </li>
              <li>
                <Link to="/track" className="hover:text-[#2B1B14]">
                  Track your order
                </Link>
              </li>
              <li>
                <Link to="/account" className="hover:text-[#2B1B14]">
                  Customer account
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-[#2B1B14]">
                  Admin portal
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-semibold text-[#2B1B14]">Order details</p>
            <ul className="space-y-2 text-sm text-[#2B1B14]/70">
              <li>
                {Math.round(settings.discount_rate * 100)}% discount on orders strictly over{' '}
                {formatRs(settings.discount_threshold)}
              </li>
              <li>
                Delivery minimum: {formatRs(settings.min_delivery_subtotal)} · Pickup has no minimum
              </li>
              <li>Payment: Cash on Delivery or Cash on Pickup</li>
              {settings.pickup_hours && <li>Hours: {settings.pickup_hours}</li>}
              {settings.store_address && <li>{settings.store_address}</li>}
            </ul>
          </div>
        </div>

        <div className="border-t border-[#2B1B14]/10 py-5 px-4 text-center text-xs text-[#2B1B14]/55">
          © {new Date().getFullYear()} Creamy Studio. All rights reserved.
        </div>
      </footer>

      <CartDrawer />
    </div>
  );
}
