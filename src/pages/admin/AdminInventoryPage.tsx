import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { callFunction, supabase } from '../../lib/supabase.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import type {
  InventoryItem,
  InventoryItemType,
  InventoryTransaction,
} from '../../types/index.ts';

const TYPE_LABELS: Record<InventoryItemType, string> = {
  finished_product: 'Finished Products',
  ingredient: 'Ingredients',
  packaging: 'Packaging',
};

export function AdminInventoryPage() {
  const { session } = useAuth();
  const [activeType, setActiveType] = useState<InventoryItemType>('finished_product');
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [transactions, setTransactions] = useState<InventoryTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Create item form
  const [newName, setNewName] = useState('');
  const [newUnit, setNewUnit] = useState('units');
  const [newQty, setNewQty] = useState('0');
  const [newReorder, setNewReorder] = useState('5');

  const loadInventory = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const [invRes, txRes] = await Promise.all([
      supabase.from('inventory').select('*').order('name', { ascending: true }),
      supabase
        .from('inventory_transactions')
        .select('*, inventory ( name, unit, item_type )')
        .order('created_at', { ascending: false })
        .limit(40),
    ]);
    setItems((invRes.data || []) as InventoryItem[]);
    setTransactions((txRes.data || []) as InventoryTransaction[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const handleCreateItem = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await callFunction('admin-inventory', {
        method: 'POST',
        accessToken: session?.access_token || null,
        body: {
          action: 'create',
          itemType: activeType,
          name: newName.trim(),
          unit: newUnit.trim() || 'units',
          quantity: Math.max(0, Number(newQty) || 0),
          reorderLevel: Math.max(0, Number(newReorder) || 0),
          trackStock: true,
        },
      });
      setNewName('');
      setNewQty('0');
      setNotice('Inventory item created.');
      await loadInventory();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add inventory item.');
    }
  };

  const handleAdjust = async (
    itemId: string,
    quantityDelta: number,
    transactionType: 'restock' | 'adjustment' | 'waste' | 'return',
    reason: string,
    trackStock: boolean,
    reorderLevel: number
  ) => {
    setError(null);
    setNotice(null);
    try {
      await callFunction('admin-inventory', {
        method: 'POST',
        accessToken: session?.access_token || null,
        body: {
          action: 'adjust',
          inventoryId: itemId,
          transactionType,
          quantityDelta,
          reason,
          trackStock,
          reorderLevel,
        },
      });
      setNotice('Stock adjustment recorded.');
      await loadInventory();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to adjust stock.');
    }
  };

  const filteredItems = items.filter((i) => i.item_type === activeType);
  const lowStockCount = items.filter(
    (i) => i.track_stock && Number(i.quantity) <= Number(i.reorder_level)
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#75472E]">Stock control</p>
        <h1 className="font-display text-3xl font-bold text-[#2B1B14] mt-1">
          Inventory Management
        </h1>
        <p className="text-sm text-[#2B1B14]/65 mt-1">
          Track finished products, ingredients, and packaging. No quantities or recipes
          are pre-invented—enter your actual studio stock below.
          {lowStockCount > 0 && (
            <span className="ml-2 text-[#991B1B] font-medium">
              {lowStockCount} low-stock alert{lowStockCount === 1 ? '' : 's'}.
            </span>
          )}
        </p>
      </div>

      <div className="inline-flex p-1 rounded-lg bg-white border border-[#2B1B14]/10 overflow-x-auto max-w-full">
        {(['finished_product', 'ingredient', 'packaging'] as InventoryItemType[]).map(
          (t) => (
            <button
              key={t}
              type="button"
              onClick={() => setActiveType(t)}
              className={`px-4 py-2 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                activeType === t ? 'bg-[#75472E] text-[#FDFBF7]' : 'text-[#2B1B14]/70'
              }`}
            >
              {TYPE_LABELS[t]}
            </button>
          )
        )}
      </div>

      {notice && (
        <p className="text-xs text-[#166534] bg-[#D5D66B]/30 px-4 py-2.5 rounded-lg">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-[#991B1B] bg-[#F3A4B9]/25 px-4 py-2.5 rounded-lg">
          {error}
        </p>
      )}

      {/* Add inventory item form */}
      <form
        onSubmit={handleCreateItem}
        className="bg-white border border-[#2B1B14]/10 rounded-xl p-5 flex flex-wrap items-end gap-4"
      >
        <div className="flex-1 min-w-[180px]">
          <label className="block text-xs font-medium mb-1">
            Add {TYPE_LABELS[activeType].toLowerCase()} item
          </label>
          <input
            required
            placeholder="Item name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-[#2B1B14]/15"
          />
        </div>
        <div className="w-28">
          <label className="block text-xs font-medium mb-1">Unit</label>
          <input
            required
            value={newUnit}
            onChange={(e) => setNewUnit(e.target.value)}
            placeholder="kg, L, pcs"
            className="w-full px-3 py-2 text-sm rounded-lg border border-[#2B1B14]/15"
          />
        </div>
        <div className="w-28">
          <label className="block text-xs font-medium mb-1">Opening qty</label>
          <input
            type="number"
            min={0}
            step="0.01"
            value={newQty}
            onChange={(e) => setNewQty(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-[#2B1B14]/15 tabular-nums"
          />
        </div>
        <div className="w-28">
          <label className="block text-xs font-medium mb-1">Reorder at</label>
          <input
            type="number"
            min={0}
            step="0.01"
            value={newReorder}
            onChange={(e) => setNewReorder(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-[#2B1B14]/15 tabular-nums"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 text-sm font-medium rounded-lg bg-[#75472E] text-[#FDFBF7] cursor-pointer"
        >
          Add Item
        </button>
      </form>

      {loading ? (
        <div className="h-48 bg-white rounded-xl animate-pulse border border-[#2B1B14]/10" />
      ) : filteredItems.length === 0 ? (
        <div className="bg-white border border-dashed border-[#2B1B14]/20 rounded-xl p-10 text-center text-sm text-[#2B1B14]/65">
          No {TYPE_LABELS[activeType].toLowerCase()} added yet.
        </div>
      ) : (
        <div className="bg-white border border-[#2B1B14]/10 rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#2B1B14]/10 text-left text-xs text-[#2B1B14]/55">
                <th className="px-5 py-3 font-medium">Item</th>
                <th className="px-4 py-3 font-medium text-right">Current</th>
                <th className="px-4 py-3 font-medium text-right">Reorder</th>
                <th className="px-4 py-3 font-medium">Tracking</th>
                <th className="px-5 py-3 font-medium">Adjust stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2B1B14]/8">
              {filteredItems.map((item) => (
                <InventoryRow key={item.id} item={item} onAdjust={handleAdjust} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Transaction History */}
      <section className="bg-white border border-[#2B1B14]/10 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#2B1B14]">
          Recent Inventory Transactions
        </h2>
        {transactions.length === 0 ? (
          <p className="text-sm text-[#2B1B14]/60">No stock movements recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#2B1B14]/10 text-left text-[#2B1B14]/55">
                  <th className="py-2 pr-4 font-medium">Time</th>
                  <th className="py-2 pr-4 font-medium">Item</th>
                  <th className="py-2 pr-4 font-medium">Type</th>
                  <th className="py-2 pr-4 font-medium text-right">Change</th>
                  <th className="py-2 pr-4 font-medium text-right">After</th>
                  <th className="py-2 font-medium">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2B1B14]/8">
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2.5 pr-4 whitespace-nowrap text-[#2B1B14]/60">
                      {new Date(tx.created_at).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-4 font-medium">{tx.inventory?.name || 'Item'}</td>
                    <td className="py-2.5 pr-4 capitalize">{tx.transaction_type}</td>
                    <td
                      className={`py-2.5 pr-4 text-right tabular-nums font-medium ${
                        Number(tx.quantity_change) >= 0 ? 'text-[#166534]' : 'text-[#991B1B]'
                      }`}
                    >
                      {Number(tx.quantity_change) > 0 ? '+' : ''}
                      {tx.quantity_change}
                    </td>
                    <td className="py-2.5 pr-4 text-right tabular-nums">{tx.quantity_after}</td>
                    <td className="py-2.5 text-[#2B1B14]/70">{tx.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function InventoryRow({
  item,
  onAdjust,
}: {
  item: InventoryItem;
  onAdjust: (
    itemId: string,
    quantityDelta: number,
    transactionType: 'restock' | 'adjustment' | 'waste' | 'return',
    reason: string,
    trackStock: boolean,
    reorderLevel: number
  ) => Promise<void>;
}) {
  const [delta, setDelta] = useState('10');
  const [reason, setReason] = useState('Manual restock');
  const [txType, setTxType] = useState<'restock' | 'adjustment' | 'waste' | 'return'>('restock');
  const [track, setTrack] = useState(item.track_stock);

  const isLow = item.track_stock && Number(item.quantity) <= Number(item.reorder_level);

  return (
    <tr>
      <td className="px-5 py-3">
        <p className="font-medium text-[#2B1B14]">{item.name}</p>
        {isLow && <p className="text-[11px] font-medium text-[#991B1B]">Low stock</p>}
      </td>
      <td className="px-4 py-3 text-right tabular-nums font-semibold">
        {item.quantity} {item.unit}
      </td>
      <td className="px-4 py-3 text-right tabular-nums text-[#2B1B14]/65">
        {item.reorder_level}
      </td>
      <td className="px-4 py-3">
        <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
          <input type="checkbox" checked={track} onChange={(e) => setTrack(e.target.checked)} />
          {track ? 'Active' : 'Off'}
        </label>
      </td>
      <td className="px-5 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={txType}
            onChange={(e) =>
              setTxType(e.target.value as 'restock' | 'adjustment' | 'waste' | 'return')
            }
            className="px-2 py-1 text-xs rounded border border-[#2B1B14]/15 bg-white"
          >
            <option value="restock">Restock (+)</option>
            <option value="adjustment">Adjust (±)</option>
            <option value="waste">Waste (−)</option>
            <option value="return">Return (+)</option>
          </select>
          <input
            type="number"
            step="0.01"
            value={delta}
            onChange={(e) => setDelta(e.target.value)}
            className="w-20 px-2 py-1 text-xs rounded border border-[#2B1B14]/15 tabular-nums"
          />
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason"
            className="w-32 px-2 py-1 text-xs rounded border border-[#2B1B14]/15"
          />
          <button
            type="button"
            onClick={() => {
              const raw = Number(delta) || 0;
              const signed = txType === 'waste' ? -Math.abs(raw) : raw;
              if (signed === 0) return;
              onAdjust(item.id, signed, txType, reason || txType, track, Number(item.reorder_level));
            }}
            className="px-3 py-1 text-xs font-medium rounded bg-[#75472E] text-[#FDFBF7] cursor-pointer"
          >
            Apply
          </button>
        </div>
      </td>
    </tr>
  );
}
