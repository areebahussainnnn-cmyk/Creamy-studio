import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { LogOut, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { supabase } from '../lib/supabase.ts';
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
  PAYMENT_STATUS_LABELS,
  formatRs,
} from '../lib/pricing.ts';
import type { OrderRecord } from '../types/index.ts';

export function AccountPage() {
  const { user, profile, isAdmin, loading, signOut, refreshProfile } = useAuth();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setPhone(profile.phone || '');
    }
  }, [profile]);

  useEffect(() => {
    if (!supabase || !user) {
      setOrdersLoading(false);
      return;
    }
    setOrdersLoading(true);
    supabase
      .from('orders')
      .select('*, order_items (*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setOrders((data || []) as OrderRecord[]);
        setOrdersLoading(false);
      });
  }, [user]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16">
        <div className="h-48 rounded-xl bg-[#F7F2E9] animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: '/account' }} replace />;
  }

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setSaveMsg(null);
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName.trim(), phone: phone.trim() })
      .eq('id', user.id);
    if (error) {
      setSaveMsg(error.message);
    } else {
      await refreshProfile();
      setSaveMsg('Profile updated.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#2B1B14]/10">
        <div>
          <p className="text-sm font-medium text-[#75472E]">{user.email}</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#2B1B14] mt-1">
            My Account
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-[#75472E] text-[#FDFBF7] hover:bg-[#5E3824]"
            >
              <Shield className="w-4 h-4" />
              Admin Panel
            </Link>
          )}
          <button
            type="button"
            onClick={() => signOut()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-[#2B1B14]/20 text-[#2B1B14] hover:bg-[#F7F2E9] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Profile details */}
        <form
          onSubmit={handleProfileSave}
          className="lg:col-span-4 bg-white border border-[#2B1B14]/10 rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-semibold text-[#2B1B14]">
            Profile Details
          </h2>
          <div>
            <label className="block text-xs font-medium text-[#2B1B14]/75 mb-1">
              Full name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#2B1B14]/15 bg-white focus:border-[#75472E] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#2B1B14]/75 mb-1">
              Phone
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#2B1B14]/15 bg-white focus:border-[#75472E] focus:outline-none"
            />
          </div>
          {saveMsg && <p className="text-xs text-[#166534]">{saveMsg}</p>}
          <button
            type="submit"
            className="w-full py-2.5 text-sm font-medium rounded-lg bg-[#75472E] text-[#FDFBF7] hover:bg-[#5E3824] cursor-pointer"
          >
            Save Changes
          </button>
        </form>

        {/* Order history */}
        <section className="lg:col-span-8 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#2B1B14]">
            Your Order History
          </h2>

          {ordersLoading ? (
            <div className="h-40 rounded-xl bg-[#F7F2E9] animate-pulse" />
          ) : orders.length === 0 ? (
            <div className="bg-white border border-dashed border-[#2B1B14]/20 rounded-xl p-10 text-center space-y-3">
              <p className="text-sm text-[#2B1B14]/70">
                You have not placed any orders with this account yet.
              </p>
              <Link
                to="/shop"
                className="inline-block px-5 py-2.5 text-sm font-medium rounded-lg bg-[#75472E] text-[#FDFBF7]"
              >
                Shop Flavors
              </Link>
            </div>
          ) : (
            <div className="bg-white border border-[#2B1B14]/10 rounded-xl divide-y divide-[#2B1B14]/8 overflow-hidden">
              {orders.map((order) => (
                <div key={order.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-semibold text-[#2B1B14] tabular-nums">
                        {order.order_number}
                      </span>
                      <span className={`text-xs font-medium ${ORDER_STATUS_STYLES[order.order_status]}`}>
                        {ORDER_STATUS_LABELS[order.order_status]}
                      </span>
                    </div>
                    <p className="text-xs text-[#2B1B14]/60">
                      {new Date(order.created_at).toLocaleString()} · {order.fulfillment_type} ·{' '}
                      {PAYMENT_STATUS_LABELS[order.payment_status]}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-semibold text-[#2B1B14] tabular-nums">
                      {formatRs(order.total_amount)}
                    </span>
                    <Link
                      to={`/track?order=${encodeURIComponent(order.order_number)}`}
                      className="text-xs font-medium text-[#75472E] hover:underline whitespace-nowrap"
                    >
                      Track
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
