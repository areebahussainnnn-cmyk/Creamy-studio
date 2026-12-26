import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase.ts';
import type { CustomerRecord } from '../../types/index.ts';

export function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) return;
    supabase
      .from('customers')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200)
      .then(({ data }) => {
        setCustomers((data || []) as CustomerRecord[]);
        setLoading(false);
      });
  }, []);

  const filtered = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.full_name.toLowerCase().includes(q) ||
      (c.phone || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#75472E]">CRM</p>
          <h1 className="font-display text-3xl font-bold text-[#2B1B14] mt-1">
            Customer Directory
          </h1>
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, phone, email..."
          className="px-3.5 py-2 text-sm bg-white border border-[#2B1B14]/15 rounded-lg w-full sm:w-64"
        />
      </div>

      {loading ? (
        <div className="h-48 bg-white rounded-xl animate-pulse border border-[#2B1B14]/10" />
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-dashed border-[#2B1B14]/20 rounded-xl p-12 text-center text-sm text-[#2B1B14]/65">
          No customer records found yet.
        </div>
      ) : (
        <div className="bg-white border border-[#2B1B14]/10 rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#2B1B14]/10 text-left text-xs text-[#2B1B14]/55">
                <th className="px-6 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Phone</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">City</th>
                <th className="px-6 py-3 font-medium text-right">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2B1B14]/8">
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td className="px-6 py-3 font-medium">{c.full_name}</td>
                  <td className="px-4 py-3 tabular-nums">{c.phone}</td>
                  <td className="px-4 py-3 text-[#2B1B14]/70">{c.email || '—'}</td>
                  <td className="px-4 py-3 text-[#2B1B14]/70">{c.city || '—'}</td>
                  <td className="px-6 py-3 text-right text-xs text-[#2B1B14]/60 tabular-nums">
                    {new Date(c.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
