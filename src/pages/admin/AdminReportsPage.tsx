import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { callFunction } from '../../lib/supabase.ts';
import { formatRs } from '../../lib/pricing.ts';
import type { AdminReportResponse } from '../../types/index.ts';

export function AdminReportsPage() {
  const { session } = useAuth();
  const [days, setDays] = useState(30);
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
      query: { days },
    })
      .then((res) => setReport(res))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load reports.'))
      .finally(() => setLoading(false));
  }, [days, session?.access_token]);

  const exportCsv = () => {
    if (!report) return;
    const rows = [
      ['Date', 'Orders', 'Revenue (PKR)'],
      ...report.dailyTrend.map((d) => [d.date, String(d.orders), String(d.revenue)]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `creamy-studio-sales-${days}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#75472E]">Financial analytics</p>
          <h1 className="font-display text-3xl font-bold text-[#2B1B14] mt-1">
            Sales Reports
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="px-3.5 py-2 text-sm bg-white border border-[#2B1B14]/15 rounded-lg"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
            <option value={365}>Last 12 months</option>
          </select>
          <button
            type="button"
            disabled={!report || report.dailyTrend.length === 0}
            onClick={exportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-[#75472E] text-[#FDFBF7] disabled:opacity-45 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download CSV
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm text-[#991B1B] bg-[#F3A4B9]/25 p-4 rounded-xl">
          {error}
        </p>
      )}

      {loading || !report ? (
        <div className="h-64 bg-white rounded-xl animate-pulse border border-[#2B1B14]/10" />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#2B1B14]/10 rounded-xl p-5">
              <p className="text-xs text-[#2B1B14]/60">Gross Subtotal</p>
              <p className="font-display text-2xl font-bold tabular-nums mt-1">
                {formatRs(report.summary.grossSubtotal)}
              </p>
            </div>
            <div className="bg-white border border-[#2B1B14]/10 rounded-xl p-5">
              <p className="text-xs text-[#2B1B14]/60">Discounts Applied</p>
              <p className="font-display text-2xl font-bold tabular-nums mt-1">
                {formatRs(report.summary.totalDiscounts)}
              </p>
            </div>
            <div className="bg-white border border-[#2B1B14]/10 rounded-xl p-5">
              <p className="text-xs text-[#2B1B14]/60">Delivery Fees</p>
              <p className="font-display text-2xl font-bold tabular-nums mt-1">
                {formatRs(report.summary.totalDeliveryFees)}
              </p>
            </div>
            <div className="bg-white border border-[#2B1B14]/10 rounded-xl p-5">
              <p className="text-xs text-[#2B1B14]/60">Net Revenue</p>
              <p className="font-display text-2xl font-bold tabular-nums mt-1">
                {formatRs(report.summary.totalRevenue)}
              </p>
            </div>
          </div>

          <section className="bg-white border border-[#2B1B14]/10 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold">Daily Sales Trend</h2>
            {report.dailyTrend.length === 0 ? (
              <p className="text-sm text-[#2B1B14]/60 py-6">
                No completed or active orders recorded in this range.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#2B1B14]/10 text-left text-xs text-[#2B1B14]/55">
                      <th className="py-2 font-medium">Date</th>
                      <th className="py-2 font-medium text-right">Orders</th>
                      <th className="py-2 font-medium text-right">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2B1B14]/8">
                    {report.dailyTrend.map((row) => (
                      <tr key={row.date}>
                        <td className="py-2.5 tabular-nums">{row.date}</td>
                        <td className="py-2.5 text-right tabular-nums">{row.orders}</td>
                        <td className="py-2.5 text-right tabular-nums font-medium">
                          {formatRs(row.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
