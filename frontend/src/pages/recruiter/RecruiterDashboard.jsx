// frontend/src/pages/recruiter/RecruiterDashboard.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { RecruiterLayout } from '../../components/layout/AppLayout';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';

export default function RecruiterDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState({ jobs: 0, applications: 0, accepted: 0, views: 0 });
  const [recentApps, setRecentApps] = useState([]);
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/companies/my').catch(() => ({ data: { company: null } })),
      api.get('/jobs', { params: { recruiter: true, limit: 5 } }).catch(() => ({ data: { jobs: [] } })),
    ]).then(([compRes, jobsRes]) => {
      setCompany(compRes.data.company);
      const jobs = jobsRes.data.jobs || [];
      const totalApps = jobs.reduce((sum, j) => sum + (j.applicantCount || 0), 0);
      setMetrics({ jobs: jobs.length, applications: totalApps, accepted: 0, views: 0 });
    }).finally(() => setLoading(false));
  }, []);

  // Show pending approval notice
  if (!loading && company?.status === 'pending') {
    return (
      <RecruiterLayout>
        <div className="main-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
          <div style={{ textAlign: 'center', maxWidth: 480 }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>⏳</div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800, marginBottom: 12 }}>Account under review</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>
              Our admin team is reviewing your company details. You'll get an email once approved — usually within 24 hours.
            </p>
            <button className="btn btn-outline" onClick={() => navigate('/recruiter/profile')}>Update company details</button>
          </div>
        </div>
      </RecruiterLayout>
    );
  }

  // Show subscription prompt
  if (!loading && company?.status === 'approved' && !company?.plan) {
    return (
      <RecruiterLayout>
        <div className="main-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
          <div style={{ textAlign: 'center', maxWidth: 480 }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🚀</div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800, marginBottom: 12 }}>Choose your plan</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>Select a subscription to start posting jobs and accessing candidates.</p>
            <button className="btn btn-accent btn-lg" onClick={() => navigate('/recruiter/subscription')}>View plans</button>
          </div>
        </div>
      </RecruiterLayout>
    );
  }

  return (
    <RecruiterLayout>
      <div className="main-content">
        <div className="dash-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div className="dash-greeting">{company?.name || 'Dashboard'} 🏢</div>
            <div className="dash-sub">Recruiter overview · {new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <span className={`badge ${company?.plan === 'pro' ? 'badge-brand' : 'badge-amber'}`}>
              {company?.plan === 'pro' ? '💎 Pro Plan' : '⚡ Starter Plan'}
            </span>
            <button className="btn btn-accent" onClick={() => navigate('/recruiter/jobs?new=1')}>+ Post job</button>
          </div>
        </div>

        {/* Metrics */}
        <div className="metrics-grid">
          {[
            { icon: '💼', num: metrics.jobs, label: 'Active jobs', action: () => navigate('/recruiter/jobs') },
            { icon: '📨', num: metrics.applications, label: 'Total applications', action: () => navigate('/recruiter/candidates') },
            { icon: '✅', num: metrics.accepted, label: 'Candidates accepted' },
            { icon: '👁️', num: metrics.views, label: 'Profile views' },
          ].map((m, i) => (
            <div key={i} className="metric-card" onClick={m.action} style={{ cursor: m.action ? 'pointer' : 'default' }}>
              <div className="metric-icon">{m.icon}</div>
              <div className="metric-num">{m.num}</div>
              <div className="metric-label">{m.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
          {/* Quick actions */}
          <div className="card">
            <div style={{ fontWeight: 700, marginBottom: 16 }}>Quick actions</div>
            {[
              { icon: '➕', label: 'Post a new job', desc: 'Publish a new opening', action: () => navigate('/recruiter/jobs?new=1') },
              { icon: '👥', label: 'View candidates', desc: 'Browse all applicants', action: () => navigate('/recruiter/candidates') },
              { icon: '🏢', label: 'Edit company profile', desc: 'Update details & logo', action: () => navigate('/recruiter/profile') },
              { icon: '💎', label: 'Upgrade plan', desc: 'Unlock all features', action: () => navigate('/recruiter/subscription') },
            ].map((a, i) => (
              <div key={i} onClick={a.action} style={{ display: 'flex', gap: 12, padding: '12px 0', borderTop: i > 0 ? '1px solid var(--border)' : 'none', cursor: 'pointer', transition: 'all 0.18s' }}>
                <div style={{ width: 36, height: 36, background: 'var(--accent-light)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 }}>{a.icon}</div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{a.label}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{a.desc}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Plan info */}
          <div className="card">
            <div style={{ fontWeight: 700, marginBottom: 16 }}>Current plan</div>
            {company?.plan === 'pro' ? (
              <div>
                <div style={{ fontSize: 32, fontFamily: 'var(--font-display)', fontWeight: 800, color: 'var(--brand)' }}>₹1,999<span style={{ fontSize: 14, fontWeight: 400, color: 'var(--text-muted)' }}>/month</span></div>
                <div style={{ color: 'var(--accent-dark)', fontWeight: 600, margin: '8px 0' }}>Pro Plan — Full access</div>
                <ul className="plan-features">
                  {['Unlimited job postings', 'Full candidate profile access', 'Contact details on acceptance', 'Excel export of candidates', 'Priority support'].map(f => (
                    <li key={f} className="plan-feature">{f}</li>
                  ))}
                </ul>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  Renews: {company?.planExpiresAt ? new Date(company.planExpiresAt).toLocaleDateString('en-IN') : 'N/A'}
                </div>
              </div>
            ) : (
              <div>
                <div style={{ fontSize: 32, fontFamily: 'var(--font-display)', fontWeight: 800, color: 'var(--brand)' }}>₹899<span style={{ fontSize: 14, fontWeight: 400, color: 'var(--text-muted)' }}>/month</span></div>
                <div style={{ color: 'var(--gold)', fontWeight: 600, margin: '8px 0' }}>Starter Plan</div>
                <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 16 }}>Upgrade to Pro to access full candidate profiles and contact details.</p>
                <button className="btn btn-accent w-full" onClick={() => navigate('/recruiter/subscription')}>Upgrade to Pro</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </RecruiterLayout>
  );
}