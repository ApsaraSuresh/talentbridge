// frontend/src/pages/admin/AdminRecruiters.jsx
import { useState, useEffect } from 'react';
import { AdminLayout } from '../../components/layout/AppLayout';
import api from '../../utils/api';

export default function AdminRecruiters() {
  const [recruiters, setRecruiters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [notif, setNotif] = useState('');

  const showNotif = (msg) => { setNotif(msg); setTimeout(() => setNotif(''), 3000); };

  const fetchRecruiters = () => {
    setLoading(true);
    api.get('/admin/recruiters', { params: { status: filter !== 'all' ? filter : undefined, search } })
      .then(({ data }) => setRecruiters(data.recruiters || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchRecruiters(); }, [filter, search]);

  const updateStatus = async (id, status) => {
    const note = status === 'rejected' ? window.prompt('Reason for rejection (optional):') : undefined;
    await api.put(`/admin/recruiters/${id}/status`, { status, note });
    showNotif(status === 'approved' ? '✅ Recruiter approved!' : '❌ Recruiter rejected.');
    fetchRecruiters();
  };

  const STATUS_CONFIG = {
    pending:  { badge: 'badge-amber', label: 'Pending' },
    approved: { badge: 'badge-green', label: 'Approved' },
    rejected: { badge: 'badge-red',   label: 'Rejected' },
  };

  const filtered = recruiters.filter(r =>
    !search || r.name?.toLowerCase().includes(search.toLowerCase()) || r.industry?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout>
      {notif && <div className="notification show">{notif}</div>}
      <div className="main-content" style={{ maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <div className="dash-greeting">Recruiter Management</div>
            <div className="dash-sub">{filtered.length} company{filtered.length !== 1 ? 'ies' : ''}</div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <input className="form-input" placeholder="Search companies..." value={search} onChange={e => setSearch(e.target.value)} style={{ width: 220 }} />
            {['all', 'pending', 'approved', 'rejected'].map(s => (
              <button key={s} className={`btn btn-sm ${filter === s ? 'btn-primary' : 'btn-outline'}`} onClick={() => setFilter(s)}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}><div className="ai-spinner" /></div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Industry</th>
                  <th>Plan</th>
                  <th>Revenue</th>
                  <th>Jobs</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>No recruiters found</td></tr>
                ) : filtered.map(r => {
                  const cfg = STATUS_CONFIG[r.status] || STATUS_CONFIG.pending;
                  const revenue = r.plan === 'pro' ? '₹1,999/mo' : r.plan === 'starter' ? '₹899/mo' : '—';
                  return (
                    <tr key={r._id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{r.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{r.recruiterEmail}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Since {new Date(r.createdAt).toLocaleDateString('en-IN')}</div>
                      </td>
                      <td style={{ fontSize: 13 }}>{r.industry || '—'}</td>
                      <td><span className={`badge ${r.plan === 'pro' ? 'badge-brand' : 'badge-gray'}`}>{r.plan || 'None'}</span></td>
                      <td style={{ fontWeight: 600 }}>{revenue}</td>
                      <td>{r.jobCount || 0}</td>
                      <td><span className={`badge ${cfg.badge}`}>{cfg.label}</span></td>
                      <td>
                        {r.status === 'pending' ? (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button className="btn btn-accent btn-sm" onClick={() => updateStatus(r._id, 'approved')}>Approve</button>
                            <button className="btn btn-danger btn-sm" onClick={() => updateStatus(r._id, 'rejected')}>Reject</button>
                          </div>
                        ) : r.status === 'approved' ? (
                          <button className="btn btn-outline btn-sm" onClick={() => updateStatus(r._id, 'rejected')}>Suspend</button>
                        ) : (
                          <button className="btn btn-outline btn-sm" onClick={() => updateStatus(r._id, 'approved')}>Re-approve</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}