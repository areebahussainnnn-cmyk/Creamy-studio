import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  BarChart3,
  Boxes,
  ClipboardList,
  IceCreamCone,
  LayoutDashboard,
  LogOut,
  Menu,
  Percent,
  Settings,
  Store,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { to: '/admin/products', label: 'Products & Prices', icon: IceCreamCone },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/discounts', label: 'Discounts', icon: Percent },
  { to: '/admin/reports', label: 'Sales Reports', icon: BarChart3 },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export function AdminLayout() {
  const { user, profile, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-[#75472E] text-[#FDFBF7]'
        : 'text-[#2B1B14]/75 hover:bg-[#F7F2E9] hover:text-[#2B1B14]'
    }`;

  return (
    <div className="min-h-screen flex bg-[#F7F2E9]/50 text-[#2B1B14]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-white border-r border-[#2B1B14]/10 shrink-0 sticky top-0 h-screen">
        <div className="px-6 py-5 border-b border-[#2B1B14]/10">
          <Link to="/admin" className="font-display text-xl font-bold text-[#2B1B14]">
            Creamy Studio
          </Link>
          <p className="text-xs text-[#75472E] mt-0.5">Administration</p>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto" aria-label="Admin navigation">
          {ADMIN_NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={linkClass}>
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-[#2B1B14]/10 space-y-2">
          <div className="px-2 pb-1">
            <p className="text-xs font-medium text-[#2B1B14] truncate">
              {profile?.full_name || 'Administrator'}
            </p>
            <p className="text-[11px] text-[#2B1B14]/55 truncate">{user?.email}</p>
          </div>
          <Link
            to="/"
            className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg text-[#2B1B14]/75 hover:bg-[#F7F2E9]"
          >
            <Store className="w-4 h-4" />
            View Storefront
          </Link>
          <button
            type="button"
            onClick={() => signOut()}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg text-[#991B1B] hover:bg-[#F3A4B9]/20 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#2B1B14]/40"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-white h-full flex flex-col border-r border-[#2B1B14]/10">
            <div className="px-5 py-4 border-b border-[#2B1B14]/10 flex items-center justify-between">
              <span className="font-display text-lg font-bold text-[#2B1B14]">
                Creamy Studio
              </span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close admin menu"
                className="p-2 rounded-lg hover:bg-[#F7F2E9]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
              {ADMIN_NAV.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setSidebarOpen(false)}
                  className={linkClass}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {label}
                </NavLink>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Main viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-30 h-14 bg-white border-b border-[#2B1B14]/10 px-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open admin menu"
            className="p-2 -ml-2 rounded-lg hover:bg-[#F7F2E9]"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-display text-lg font-bold text-[#2B1B14]">
            Admin Panel
          </span>
          <Link to="/" className="text-xs font-medium text-[#75472E]">
            Store
          </Link>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
