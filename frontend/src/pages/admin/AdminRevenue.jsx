// frontend/src/pages/admin/AdminRevenue.jsx
import { useState, useEffect } from 'react';
import { AdminLayout } from '../../components/layout/AppLayout';
import api from '../../utils/api';

export default function AdminRevenue() {
  const [revenue, setRevenue] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/revenue')
      .then(({ data }) => setRevenue(data))
      .finally(() => setLoading(false));
  }, []);

  const months = revenue?.monthly || [];
  const maxRev = months.length > 0 ? Math.max(...months.map(m => m.amount)) : 1;

  return (
    <AdminLayout>
      <div className="main-content" style={{ maxWidth: 900, margin: '0 auto' }}>
        <div className="dash-header">
          <div className="dash-greeting">Revenue Analytics 💰</div>
          <div className="dash-sub">Subscription revenue breakdown</div>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 64 }}><div className="ai-spinner" /></div>
        ) : (
          <>
            <div className="metrics-grid" style={{ marginBottom: 28 }}>
              {[
                { icon: '💰', num: revenue?.thisMonth ? `₹${(revenue.thisMonth / 100000).toFixed(1)}L` : '₹0', label: 'This month' },
                { icon: '📈', num: revenue?.projected ? `₹${(revenue.projected / 100000).toFixed(1)}L` : '₹0', label: 'Projected (next month)' },
                { icon: '🏦', num: revenue?.totalArr ? `₹${(revenue.totalArr / 10000000).toFixed(2)}Cr` : '₹0', label: 'Total ARR' },
                { icon: '💎', num: revenue?.proCount || 0, label: 'Pro subscribers' },
              ].map((m, i) => (
                <div key={i} className="metric-card">
                  <div className="metric-icon">{m.icon}</div>
                  <div className="metric-num">{m.num}</div>
                  <div className="metric-label">{m.label}</div>
                </div>
              ))}
            </div>

            {/* Bar chart */}
            <div className="card">
              <div style={{ fontWeight: 700, marginBottom: 20 }}>Monthly Revenue Trend (₹ Lakhs)</div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: 200, paddingTop: 20 }}>
                {months.map((m, i) => {
                  const heightPct = maxRev > 0 ? (m.amount / maxRev) * 160 : 0;
                  const isLatest = i === months.length - 1;
                  return (
                    <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent-dark)' }}>₹{(m.amount / 100000).toFixed(1)}L</div>
                      <div style={{ width: '100%', background: isLatest ? 'var(--accent)' : 'var(--accent-light)', borderRadius: '6px 6px 0 0', height: `${heightPct}px`, transition: 'height 0.5s' }} />
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{m.label}</div>
                    </div>
                  );
                })}
                {months.length === 0 && (
                  <div style={{ flex: 1, textAlign: 'center', color: 'var(--text-muted)', paddingTop: 60 }}>No revenue data yet</div>
                )}
              </div>
            </div>

            {/* Plan breakdown */}
            <div className="card" style={{ marginTop: 24 }}>
              <div style={{ fontWeight: 700, marginBottom: 16 }}>Plan breakdown</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                {[
                  { name: 'Pro Plan', price: 1999, count: revenue?.proCount || 0, color: 'var(--brand)' },
                  { name: 'Starter Plan', price: 899, count: revenue?.starterCount || 0, color: 'var(--accent)' },
                ].map((p, i) => (
                  <div key={i} style={{ background: 'var(--surface)', borderRadius: 'var(--radius-md)', padding: 20 }}>
                    <div style={{ fontWeight: 700, marginBottom: 4 }}>{p.name}</div>
                    <div style={{ fontSize: 28, fontFamily: 'var(--font-display)', fontWeight: 800, color: p.color }}>
                      ₹{((p.count * p.price) / 100000).toFixed(1)}L<span style={{ fontSize: 13, fontWeight: 400, color: 'var(--text-muted)' }}>/mo</span>
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>{p.count} active subscribers · ₹{p.price.toLocaleString()}/mo each</div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}