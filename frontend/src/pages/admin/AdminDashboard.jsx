// frontend/src/pages/admin/AdminDashboard.jsx
import { useState, useEffect } from 'react';
import { AdminLayout } from '../../components/layout/AppLayout';
import api from '../../utils/api';

export default function AdminDashboard() {
  const [metrics, setMetrics] = useState(null);
  const [pendingRecruiters, setPendingRecruiters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notif, setNotif] = useState('');

  const showNotif = (msg) => { setNotif(msg); setTimeout(() => setNotif(''), 3000); };

  const fetchData = () => {
    setLoading(true);
    Promise.all([
      api.get('/admin/dashboard'),
      api.get('/admin/recruiters', { params: { status: 'pending' } }),
    ]).then(([metricsRes, recruitersRes]) => {
      setMetrics(metricsRes.data.metrics);
      setPendingRecruiters(recruitersRes.data.recruiters || []);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, []);

  const approveRecruiter = async (id) => {
    await api.put(`/admin/recruiters/${id}/status`, { status: 'approved' });
    showNotif('✅ Recruiter approved! Email sent.');
    fetchData();
  };

  const rejectRecruiter = async (id) => {
    const note = window.prompt('Reason for rejection (optional):');
    await api.put(`/admin/recruiters/${id}/status`, { status: 'rejected', note });
    showNotif('❌ Recruiter rejected.');
    fetchData();
  };

  const METRIC_CARDS = metrics ? [
    { icon: '👥', num: metrics.totalSeekers?.toLocaleString('en-IN'), label: 'Total Job Seekers', change: metrics.seekersThisMonth ? `↑ ${metrics.seekersThisMonth.toLocaleString()} this month` : null },
    { icon: '🏢', num: metrics.totalRecruiters?.toLocaleString('en-IN'), label: 'Active Recruiters', change: metrics.recruitersThisMonth ? `↑ ${metrics.recruitersThisMonth} this month` : null },
    { icon: '💼', num: metrics.totalJobs?.toLocaleString('en-IN'), label: 'Jobs Posted', change: metrics.jobsThisMonth ? `↑ ${metrics.jobsThisMonth.toLocaleString()} this month` : null },
    { icon: '✅', num: metrics.successfulHires?.toLocaleString('en-IN'), label: 'Successful Hires' },
    { icon: '💰', num: metrics.monthlyRevenue ? `₹${(metrics.monthlyRevenue / 100000).toFixed(1)}L` : '₹0', label: 'Monthly Revenue' },
    { icon: '⏳', num: metrics.pendingApprovals, label: 'Pending Approvals' },
  ] : [];

  return (
    <AdminLayout>
      {notif && <div className="notification show">{notif}</div>}

      <div className="main-content" style={{ maxWidth: 1100, margin: '0 auto' }}>
        <div className="dash-header">
          <div className="dash-greeting">Admin Dashboard 🛡️</div>
          <div className="dash-sub">Platform overview · {new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</div>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 64 }}><div className="ai-spinner" /></div>
        ) : (
          <>
            {/* Metrics */}
            <div className="metrics-grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', marginBottom: 28 }}>
              {METRIC_CARDS.map((m, i) => (
                <div key={i} className="metric-card">
                  <div className="metric-icon">{m.icon}</div>
                  <div className="metric-num">{m.num ?? '—'}</div>
                  <div className="metric-label">{m.label}</div>
                  {m.change && <div className="metric-change change-up">{m.change}</div>}
                </div>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
              {/* Pending approvals */}
              <div className="card">
                <div style={{ fontWeight: 700, marginBottom: 16 }}>
                  Pending approvals
                  {pendingRecruiters.length > 0 && <span className="badge badge-amber" style={{ marginLeft: 8 }}>{pendingRecruiters.length}</span>}
                </div>
                {pendingRecruiters.length === 0 ? (
                  <div style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center', padding: 24 }}>
                    ✅ All caught up! No pending approvals.
                  </div>
                ) : (
                  pendingRecruiters.slice(0, 5).map(r => (
                    <div key={r._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px', background: 'var(--surface)', borderRadius: 'var(--radius-md)', marginBottom: 8 }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{r.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{r.industry} · {r.recruiterEmail}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                          Applied {new Date(r.createdAt).toLocaleDateString('en-IN')}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-accent btn-sm" onClick={() => approveRecruiter(r._id)}>Approve</button>
                        <button className="btn btn-danger btn-sm" onClick={() => rejectRecruiter(r._id)}>Reject</button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Revenue breakdown */}
              <div className="card">
                <div style={{ fontWeight: 700, marginBottom: 16 }}>Revenue by plan</div>
                {[
                  { plan: 'Pro Plan (₹1,999/mo)', subs: metrics?.proSubscribers || 0, color: 'var(--brand)' },
                  { plan: 'Starter (₹899/mo)',    subs: metrics?.starterSubscribers || 0, color: 'var(--accent)' },
                ].map((p, i) => {
                  const total = (metrics?.proSubscribers || 0) + (metrics?.starterSubscribers || 0);
                  const pct = total > 0 ? Math.round((p.subs / total) * 100) : 0;
                  return (
                    <div key={i} style={{ marginBottom: 20 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <span style={{ fontSize: 14 }}>{p.plan}</span>
                        <span style={{ fontWeight: 700, fontSize: 14 }}>
                          ₹{((p.subs * (i === 0 ? 1999 : 899)) / 100000).toFixed(1)}L/mo
                        </span>
                      </div>
                      <div style={{ height: 8, background: 'var(--border)', borderRadius: 99 }}>
                        <div style={{ height: '100%', width: `${pct}%`, background: p.color, borderRadius: 99, transition: 'width 0.8s ease' }} />
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{p.subs} subscribers</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}