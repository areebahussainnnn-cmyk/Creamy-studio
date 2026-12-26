import { useEffect, useState, type FormEvent } from 'react';
import { callFunction } from '../../lib/supabase.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { useStore } from '../../context/StoreContext.tsx';

export function AdminSettingsPage({ section }: { section: 'general' | 'discounts' }) {
  const { session } = useAuth();
  const { settings, refreshCatalog } = useStore();

  const [storeName, setStoreName] = useState(settings.store_name);
  const [tagline, setTagline] = useState(settings.tagline);
  const [deliveryFee, setDeliveryFee] = useState(String(settings.delivery_fee));
  const [minDeliverySubtotal, setMinDeliverySubtotal] = useState(
    String(settings.min_delivery_subtotal)
  );
  const [discountEnabled, setDiscountEnabled] = useState(settings.discount_enabled);
  const [discountThreshold, setDiscountThreshold] = useState(
    String(settings.discount_threshold)
  );
  const [discountPercent, setDiscountPercent] = useState(
    String(Math.round(settings.discount_rate * 100))
  );
  const [contactPhone, setContactPhone] = useState(settings.contact_phone || '');
  const [contactEmail, setContactEmail] = useState(settings.contact_email || '');
  const [storeAddress, setStoreAddress] = useState(settings.store_address || '');
  const [pickupHours, setPickupHours] = useState(settings.pickup_hours || '');

  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setStoreName(settings.store_name);
    setTagline(settings.tagline);
    setDeliveryFee(String(settings.delivery_fee));
    setMinDeliverySubtotal(String(settings.min_delivery_subtotal));
    setDiscountEnabled(settings.discount_enabled);
    setDiscountThreshold(String(settings.discount_threshold));
    setDiscountPercent(String(Math.round(settings.discount_rate * 100)));
    setContactPhone(settings.contact_phone || '');
    setContactEmail(settings.contact_email || '');
    setStoreAddress(settings.store_address || '');
    setPickupHours(settings.pickup_hours || '');
  }, [settings]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setError(null);
    try {
      await callFunction('admin-settings', {
        method: 'PATCH',
        accessToken: session?.access_token || null,
        body: {
          storeName: storeName.trim(),
          tagline: tagline.trim(),
          deliveryFee: Math.max(0, Number(deliveryFee) || 0),
          minDeliverySubtotal: Math.max(0, Number(minDeliverySubtotal) || 0),
          discountEnabled,
          discountThreshold: Math.max(0, Number(discountThreshold) || 0),
          discountRate: Math.max(0, Math.min(0.9, (Number(discountPercent) || 0) / 100)),
          contactPhone: contactPhone.trim(),
          contactEmail: contactEmail.trim(),
          storeAddress: storeAddress.trim(),
          pickupHours: pickupHours.trim(),
        },
      });
      await refreshCatalog();
      setNotice('Settings saved and applied to both storefront and checkout validation.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <p className="text-xs font-medium text-[#75472E]">Configuration</p>
        <h1 className="font-display text-3xl font-bold text-[#2B1B14] mt-1">
          {section === 'discounts' ? 'Discount Rules' : 'Business Settings'}
        </h1>
        <p className="text-sm text-[#2B1B14]/65 mt-1">
          {section === 'discounts'
            ? 'Orders must have a subtotal strictly greater than the threshold to qualify.'
            : 'Manage delivery fees, minimum delivery subtotal, and store contact details.'}
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white border border-[#2B1B14]/10 rounded-xl p-6 space-y-5"
      >
        {section === 'discounts' ? (
          <>
            <label className="flex items-center gap-3 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={discountEnabled}
                onChange={(e) => setDiscountEnabled(e.target.checked)}
              />
              Enable automatic subtotal discount
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1.5">
                  Strict threshold (Rs.)
                </label>
                <input
                  type="number"
                  min={0}
                  value={discountThreshold}
                  onChange={(e) => setDiscountThreshold(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#2B1B14]/15 tabular-nums"
                />
                <p className="text-[11px] text-[#2B1B14]/55 mt-1">
                  Exactly Rs. {Number(discountThreshold || 0).toLocaleString('en-PK')} does
                  not qualify.
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5">
                  Discount percentage (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={90}
                  step="1"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#2B1B14]/15 tabular-nums"
                />
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1.5">Store name</label>
                <input
                  required
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#2B1B14]/15"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5">Tagline</label>
                <input
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#2B1B14]/15"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1.5">
                  Delivery fee (Rs.)
                </label>
                <input
                  type="number"
                  min={0}
                  value={deliveryFee}
                  onChange={(e) => setDeliveryFee(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#2B1B14]/15 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5">
                  Minimum delivery subtotal (Rs.)
                </label>
                <input
                  type="number"
                  min={0}
                  value={minDeliverySubtotal}
                  onChange={(e) => setMinDeliverySubtotal(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#2B1B14]/15 tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1.5">Contact phone</label>
                <input
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#2B1B14]/15"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5">Contact email</label>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#2B1B14]/15"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5">Pickup hours</label>
              <input
                value={pickupHours}
                onChange={(e) => setPickupHours(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#2B1B14]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5">Studio address</label>
              <textarea
                rows={2}
                value={storeAddress}
                onChange={(e) => setStoreAddress(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#2B1B14]/15"
              />
            </div>
          </>
        )}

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

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 text-sm font-medium rounded-lg bg-[#75472E] text-[#FDFBF7] hover:bg-[#5E3824] disabled:opacity-50 cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </div>
  );
}
