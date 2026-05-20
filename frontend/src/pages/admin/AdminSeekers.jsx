// frontend/src/pages/admin/AdminSeekers.jsx
import { useState, useEffect } from 'react';
import { AdminLayout } from '../../components/layout/AppLayout';
import api from '../../utils/api';

export default function AdminSeekers() {
  const [seekers, setSeekers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [notif, setNotif] = useState('');

  const showNotif = (msg) => { setNotif(msg); setTimeout(() => setNotif(''), 3000); };

  const fetchSeekers = () => {
    setLoading(true);
    api.get('/admin/seekers', { params: { search, page, limit: 20 } })
      .then(({ data }) => { setSeekers(data.seekers || []); setTotalPages(data.totalPages || 1); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchSeekers(); }, [search, page]);

  const suspendSeeker = async (id, active) => {
    await api.put(`/admin/seekers/${id}/suspend`);
    showNotif(active ? '🚫 Seeker suspended' : '✅ Seeker re-activated');
    fetchSeekers();
  };

  return (
    <AdminLayout>
      {notif && <div className="notification show">{notif}</div>}
      <div className="main-content" style={{ maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <div className="dash-greeting">Job Seekers</div>
            <div className="dash-sub">All registered job seekers</div>
          </div>
          <input className="form-input" placeholder="Search by name or email..." value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }} style={{ width: 260 }} />
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}><div className="ai-spinner" /></div>
          ) : (
            <table className="admin-table">
              <thead><tr><th>Name</th><th>Email</th><th>Location</th><th>Skills</th><th>Applications</th><th>Joined</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {seekers.length === 0 ? (
                  <tr><td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>No seekers found</td></tr>
                ) : seekers.map(s => (
                  <tr key={s._id}>
                    <td><div style={{ fontWeight: 600 }}>{s.firstName} {s.lastName}</div></td>
                    <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>{s.email}</td>
                    <td style={{ fontSize: 13 }}>{[s.city, s.state].filter(Boolean).join(', ') || '—'}</td>
                    <td>{s.skills?.length || 0} skills</td>
                    <td>{s.applicationCount || 0}</td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{new Date(s.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                    <td><span className={`badge ${s.isActive !== false ? 'badge-green' : 'badge-gray'}`}>{s.isActive !== false ? 'Active' : 'Suspended'}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-outline btn-sm" onClick={() => window.open(`/admin/seekers/${s._id}`, '_blank')}>View</button>
                        <button className={`btn btn-sm ${s.isActive !== false ? 'btn-danger' : 'btn-accent'}`}
                          onClick={() => suspendSeeker(s._id, s.isActive !== false)}>
                          {s.isActive !== false ? 'Suspend' : 'Restore'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 24 }}>
            <button className="btn btn-outline btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>← Prev</button>
            <span style={{ padding: '6px 14px', fontSize: 13, color: 'var(--text-muted)' }}>Page {page} of {totalPages}</span>
            <button className="btn btn-outline btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next →</button>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

// ════════════════════════════════════════════════
// frontend/src/components/auth/ProtectedRoute.jsx
// ════════════════════════════════════════════════
export function ProtectedRoute({ children }) {
  const { useAuth } = require('../../context/AuthContext');
  const { Navigate } = require('react-router-dom');
  const { user, loading } = useAuth();
  if (loading) return <div style={{ display:'flex',alignItems:'center',justifyContent:'center',height:'100vh' }}><div className="ai-spinner" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

// ════════════════════════════════════════════════
// frontend/src/components/auth/RoleRoute.jsx
// ════════════════════════════════════════════════
export function RoleRoute({ children, roles }) {
  const { useAuth } = require('../../context/AuthContext');
  const { Navigate } = require('react-router-dom');
  const { user } = useAuth();
  if (!roles.includes(user?.role)) return <Navigate to="/" replace />;
  return children;
}

// ════════════════════════════════════════════════
// frontend/src/components/auth/OnboardingGuard.jsx
// Redirects seeker to onboarding if not completed
// ════════════════════════════════════════════════
export function OnboardingGuard({ children }) {
  const { useAuth } = require('../../context/AuthContext');
  const { Navigate } = require('react-router-dom');
  const { user } = useAuth();
  if (user?.role === 'seeker' && !user?.onboardingComplete) return <Navigate to="/onboarding" replace />;
  return children;
}