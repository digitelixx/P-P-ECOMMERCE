import { FormEvent, useEffect, useState } from 'react';
import { CreditCard, MessageCircle, QrCode, Truck } from 'lucide-react';
import { ModuleSettings, updatePaymentConfig } from '../../lib/api';

interface PaymentConfig {
  gatewayProvider?: string;
  gatewayKeyId?: string;
  upiId?: string;
  qrImageUrl?: string;
  bankDetails?: string;
  whatsappNumber?: string;
}

export function PaymentSettings({
  token,
  settings,
  onUpdated,
}: {
  token: string;
  settings: ModuleSettings;
  onUpdated: (next: ModuleSettings) => void;
}) {
  const initial: PaymentConfig = (() => {
    if (!settings.paymentConfig) return {};
    try {
      return JSON.parse(settings.paymentConfig) as PaymentConfig;
    } catch {
      return {};
    }
  })();

  const [gatewayProvider, setGatewayProvider] = useState(initial.gatewayProvider || 'Razorpay');
  const [gatewayKeyId, setGatewayKeyId] = useState(initial.gatewayKeyId || '');
  const [upiId, setUpiId] = useState(initial.upiId || '');
  const [qrImageUrl, setQrImageUrl] = useState(initial.qrImageUrl || '');
  const [bankDetails, setBankDetails] = useState(initial.bankDetails || '');
  const [whatsappNumber, setWhatsappNumber] = useState(initial.whatsappNumber || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!error && !saved) return;
    const t = setTimeout(() => {
      setError(null);
      setSaved(false);
    }, 3000);
    return () => clearTimeout(t);
  }, [error, saved]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const payload: PaymentConfig = {
        gatewayProvider,
        gatewayKeyId: gatewayKeyId.trim(),
        upiId: upiId.trim(),
        qrImageUrl: qrImageUrl || undefined,
        bankDetails: bankDetails.trim(),
        whatsappNumber: whatsappNumber.trim(),
      };
      const updated = await updatePaymentConfig(token, JSON.stringify(payload));
      onUpdated(updated);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save payment settings');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} style={{ display: 'grid', gap: 16, maxWidth: 760 }}>
      {settings.onlinePaymentEnabled && (
        <div
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            padding: 18,
            display: 'grid',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 600 }}>
            <CreditCard size={18} color="var(--accent)" />
            <span>Online Payment Gateway</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <select
              value={gatewayProvider}
              onChange={(e) => setGatewayProvider(e.target.value)}
              style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
            >
              <option value="Razorpay">Razorpay</option>
              <option value="Cashfree">Cashfree</option>
              <option value="PhonePe">PhonePe</option>
              <option value="Stripe">Stripe</option>
            </select>
            <input
              type="text"
              value={gatewayKeyId}
              onChange={(e) => setGatewayKeyId(e.target.value)}
              placeholder="Public Key / Merchant ID (e.g. rzp_test_...)"
              style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
            />
          </div>
        </div>
      )}

      {settings.codEnabled && (
        <div
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            padding: 18,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 600 }}>
            <Truck size={18} color="var(--accent)" />
            <span>Cash on Delivery (COD)</span>
          </div>
          <span style={{ fontSize: 12, padding: '3px 10px', borderRadius: 999, background: '#dcfce7', color: '#166534', fontWeight: 600 }}>
            Active
          </span>
        </div>
      )}

      {settings.manualUpiEnabled && (
        <div
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            padding: 18,
            display: 'grid',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 600 }}>
            <QrCode size={18} color="var(--accent)" />
            <span>Manual UPI / QR / Bank Transfer</span>
          </div>
          <input
            type="text"
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
            placeholder="UPI ID (e.g. mystore@okicici)"
            style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
          />
          <input
            type="text"
            value={bankDetails}
            onChange={(e) => setBankDetails(e.target.value)}
            placeholder="Bank Account / IFSC (optional)"
            style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '7px 12px',
                border: '1px solid var(--border)',
                borderRadius: 6,
                fontSize: 13,
                cursor: 'pointer',
                background: '#f8fafc',
              }}
            >
              <span>{qrImageUrl ? 'Change QR Code' : 'Select QR Code Image'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (file.size > 1024 * 1024) {
                    setError('QR image must be under 1 MB');
                    return;
                  }
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === 'string') setQrImageUrl(reader.result);
                  };
                  reader.readAsDataURL(file);
                }}
              />
            </label>
            {qrImageUrl && (
              <div style={{ position: 'relative' }}>
                <img
                  src={qrImageUrl}
                  alt="UPI QR"
                  style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border)' }}
                />
                <button
                  type="button"
                  onClick={() => setQrImageUrl('')}
                  title="Remove QR Code"
                  style={{
                    position: 'absolute',
                    top: -6,
                    right: -6,
                    width: 18,
                    height: 18,
                    borderRadius: 999,
                    border: 'none',
                    background: 'var(--danger)',
                    color: '#fff',
                    fontSize: 11,
                    display: 'grid',
                    placeItems: 'center',
                    padding: 0,
                  }}
                >
                  ×
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {settings.whatsappOrderEnabled && (
        <div
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            padding: 18,
            display: 'grid',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 600 }}>
            <MessageCircle size={18} color="var(--accent)" />
            <span>WhatsApp Order / Checkout</span>
          </div>
          <input
            type="text"
            value={whatsappNumber}
            onChange={(e) => setWhatsappNumber(e.target.value)}
            placeholder="WhatsApp Number with country code (e.g. 919876543210)"
            style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
          />
        </div>
      )}

      {error && <div style={{ color: 'var(--danger)', fontSize: 13 }}>{error}</div>}
      {saved && <div style={{ color: 'var(--success)', fontSize: 13 }}>Payment settings saved.</div>}

      <div>
        <button
          type="submit"
          disabled={saving}
          style={{
            padding: '9px 18px',
            background: 'var(--accent)',
            color: '#fff',
            border: 'none',
            borderRadius: 6,
            fontWeight: 600,
          }}
        >
          {saving ? 'Saving...' : 'Save Payment Settings'}
        </button>
      </div>
    </form>
  );
}
