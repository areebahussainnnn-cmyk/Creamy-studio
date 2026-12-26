import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.tsx';
import { callFunction } from '../../lib/supabase.ts';
import { formatRs } from '../../lib/pricing.ts';
import type { AdminReportResponse } from '../../types/index.ts';

export function AdminDashboardPage() {
  const { session } = useAuth();
  const [report, setReport] = useState<AdminReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!session?.access_token) return;
    setLoading(true);
    setError(null);
    callFunction<AdminReportResponse>('admin-reports', {
      method: 'GET',
      accessToken: session.access_token,
      query: { days: 30 },
    })
      .then((data) => setReport(data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load analytics.'))
      .finally(() => setLoading(false));
  }, [session?.access_token]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-56 bg-white rounded-lg animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 bg-white rounded-xl animate-pulse border border-[#2B1B14]/10" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#75472E]">Last 30 days</p>
          <h1 className="font-display text-3xl font-bold text-[#2B1B14] mt-1">
            Dashboard Overview
          </h1>
        </div>
        <Link
          to="/admin/reports"
          className="px-4 py-2 text-xs font-medium rounded-lg border border-[#2B1B14]/15 bg-white hover:bg-[#F7F2E9]"
        >
          Full Reports
        </Link>
      </div>

      {error && (
        <p role="alert" className="text-sm text-[#991B1B] bg-[#F3A4B9]/25 p-4 rounded-xl">
          {error}
        </p>
      )}

      {report && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#2B1B14]/10 rounded-xl p-5">
              <p className="text-xs text-[#2B1B14]/60">Net Revenue</p>
              <p className="font-display text-2xl font-bold text-[#2B1B14] tabular-nums mt-1">
                {formatRs(report.summary.totalRevenue)}
              </p>
              <p className="text-xs text-[#75472E] mt-1 tabular-nums">
                {report.summary.activeOrders} active orders
              </p>
            </div>

            <div className="bg-white border border-[#2B1B14]/10 rounded-xl p-5">
              <p className="text-xs text-[#2B1B14]/60">Average Order Value</p>
              <p className="font-display text-2xl font-bold text-[#2B1B14] tabular-nums mt-1">
                {formatRs(report.summary.avgOrderValue)}
              </p>
              <p className="text-xs text-[#2B1B14]/55 mt-1 tabular-nums">
                {report.summary.totalOrders} total orders
              </p>
            </div>

            <div className="bg-white border border-[#2B1B14]/10 rounded-xl p-5">
              <p className="text-xs text-[#2B1B14]/60">Discounts Granted</p>
              <p className="font-display text-2xl font-bold text-[#2B1B14] tabular-nums mt-1">
                {formatRs(report.summary.totalDiscounts)}
              </p>
              <p className="text-xs text-[#2B1B14]/55 mt-1 tabular-nums">
                {report.summary.discountedOrderCount} qualifying orders
              </p>
            </div>

            <div className="bg-white border border-[#2B1B14]/10 rounded-xl p-5">
              <p className="text-xs text-[#2B1B14]/60">Low-Stock Alerts</p>
              <p
                className={`font-display text-2xl font-bold tabular-nums mt-1 ${
                  report.summary.lowStockCount > 0 ? 'text-[#991B1B]' : 'text-[#166534]'
                }`}
              >
                {report.summary.lowStockCount}
              </p>
              <Link to="/admin/inventory" className="text-xs text-[#75472E] hover:underline mt-1 inline-block">
                Manage inventory
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-[#2B1B14]/10 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-xl font-semibold text-[#2B1B14]">
                Revenue by Flavor
              </h2>
              {report.flavorBreakdown.length === 0 ? (
                <p className="text-sm text-[#2B1B14]/60 py-6">
                  No sales recorded in the last 30 days.
                </p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#2B1B14]/10 text-left text-xs text-[#2B1B14]/60">
                      <th className="py-2 font-medium">Flavor</th>
                      <th className="py-2 font-medium text-right">Units</th>
                      <th className="py-2 font-medium text-right">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2B1B14]/8">
                    {report.flavorBreakdown.map((row) => (
                      <tr key={row.name}>
                        <td className="py-2.5 font-medium">{row.name}</td>
                        <td className="py-2.5 text-right tabular-nums">{row.units}</td>
                        <td className="py-2.5 text-right tabular-nums font-medium">
                          {formatRs(row.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>

            <section className="bg-white border border-[#2B1B14]/10 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-xl font-semibold text-[#2B1B14]">
                Revenue by Category
              </h2>
              {report.categoryBreakdown.length === 0 ? (
                <p className="text-sm text-[#2B1B14]/60 py-6">
                  No category sales recorded in the last 30 days.
                </p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#2B1B14]/10 text-left text-xs text-[#2B1B14]/60">
                      <th className="py-2 font-medium">Category</th>
                      <th className="py-2 font-medium text-right">Units</th>
                      <th className="py-2 font-medium text-right">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2B1B14]/8">
                    {report.categoryBreakdown.map((row) => (
                      <tr key={row.name}>
                        <td className="py-2.5 font-medium">{row.name}</td>
                        <td className="py-2.5 text-right tabular-nums">{row.units}</td>
                        <td className="py-2.5 text-right tabular-nums font-medium">
                          {formatRs(row.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          </div>

          {report.lowStockItems.length > 0 && (
            <section className="bg-white border border-[#991B1B]/25 rounded-xl p-6 space-y-3">
              <h2 className="font-display text-lg font-semibold text-[#991B1B]">
                Items at or below reorder level
              </h2>
              <ul className="divide-y divide-[#2B1B14]/8 text-sm">
                {report.lowStockItems.map((item) => (
                  <li key={item.id} className="py-2.5 flex justify-between">
                    <span>{item.name}</span>
                    <span className="tabular-nums font-medium text-[#991B1B]">
                      {item.quantity} {item.unit} (reorder at {item.reorder_level})
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
