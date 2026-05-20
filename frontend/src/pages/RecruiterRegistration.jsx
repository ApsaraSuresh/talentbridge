// frontend/src/pages/RecruiterRegistration.jsx
// Recruiter company registration — submitted for admin approval
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

export default function RecruiterRegistration() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0); // 0 = account, 1 = company
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [account, setAccount] = useState({ email: '', password: '' });
  const [company, setCompany] = useState({
    name: '', industry: '', website: '', size: '', description: '',
    gstin: '', panNumber: '', headquarters: '',
  });

  const handleAccount = async (e) => {
    e.preventDefault();
    if (!account.email || account.password.length < 8) { setError('Valid email and 8+ char password required.'); return; }
    setStep(1); setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!company.name || !company.industry) { setError('Company name and industry are required.'); return; }
    setLoading(true); setError('');
    try {
      // Create recruiter account
      const user = await signup(account.email, account.password, 'recruiter');
      // Register company (pending admin approval)
      await api.post('/companies', { ...company, recruiterId: user._id });
      navigate('/recruiter/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 520 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Link to="/" className="nav-logo" style={{ justifyContent: 'center', marginBottom: 8, display: 'flex' }}>
            TalentBridge<span className="logo-dot">.</span>
          </Link>
          <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>Register your company to start hiring</div>
        </div>

        {/* Progress */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
          {['Account setup', 'Company details'].map((s, i) => (
            <div key={i} style={{ flex: 1, textAlign: 'center' }}>
              <div style={{ height: 4, background: i <= step ? 'var(--accent)' : 'var(--border)', borderRadius: 99, marginBottom: 6, transition: 'background 0.3s' }} />
              <div style={{ fontSize: 12, color: i === step ? 'var(--brand)' : 'var(--text-muted)', fontWeight: i === step ? 600 : 400 }}>{s}</div>
            </div>
          ))}
        </div>

        <div className="card" style={{ padding: 32 }}>
          {error && <div style={{ background: 'var(--danger-light)', border: '1px solid var(--danger)', borderRadius: 'var(--radius-md)', padding: '10px 14px', color: 'var(--danger)', fontSize: 13, marginBottom: 20 }}>{error}</div>}

          {step === 0 ? (
            <form onSubmit={handleAccount} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 20, marginBottom: 8 }}>Create recruiter account</h2>
              <div className="form-group">
                <label className="form-label">Work email *</label>
                <input className="form-input" type="email" value={account.email} onChange={e => setAccount(a => ({ ...a, email: e.target.value }))} placeholder="hr@yourcompany.com" required autoFocus />
              </div>
              <div className="form-group">
                <label className="form-label">Password *</label>
                <input className="form-input" type="password" value={account.password} onChange={e => setAccount(a => ({ ...a, password: e.target.value }))} placeholder="Min. 8 characters" required />
              </div>
              <button className="btn btn-primary w-full btn-lg" type="submit">Continue →</button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setStep(0)}>←</button>
                <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 20 }}>Company details</h2>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Company name *</label>
                  <input className="form-input" value={company.name} onChange={e => setCompany(c => ({ ...c, name: e.target.value }))} placeholder="Acme Technologies Pvt. Ltd." required />
                </div>
                <div className="form-group">
                  <label className="form-label">Industry *</label>
                  <select className="form-select" value={company.industry} onChange={e => setCompany(c => ({ ...c, industry: e.target.value }))} required>
                    <option value="">Select industry</option>
                    {['Information Technology', 'Software Product', 'BPO / ITES', 'Banking & Finance', 'Healthcare', 'E-commerce', 'Manufacturing', 'Education', 'Consulting', 'Media & Entertainment', 'Other'].map(i => <option key={i}>{i}</option>)}
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Company size</label>
                  <select className="form-select" value={company.size} onChange={e => setCompany(c => ({ ...c, size: e.target.value }))}>
                    <option value="">Select size</option>
                    {['1–10', '11–50', '51–200', '201–500', '500–1000', '1000+'].map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Headquarters</label>
                  <input className="form-input" value={company.headquarters} onChange={e => setCompany(c => ({ ...c, headquarters: e.target.value }))} placeholder="Chennai, Tamil Nadu" />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Website</label>
                <input className="form-input" type="url" value={company.website} onChange={e => setCompany(c => ({ ...c, website: e.target.value }))} placeholder="https://yourcompany.com" />
              </div>

              <div className="form-group">
                <label className="form-label">Company description</label>
                <textarea className="form-textarea" value={company.description} onChange={e => setCompany(c => ({ ...c, description: e.target.value }))} placeholder="Brief description of your company, culture, and what you do..." style={{ minHeight: 80 }} />
              </div>

              <hr className="section-divider" />
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Legal verification (for admin review)</div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">GSTIN</label>
                  <input className="form-input" value={company.gstin} onChange={e => setCompany(c => ({ ...c, gstin: e.target.value }))} placeholder="27AAPFU0939F1ZV" />
                </div>
                <div className="form-group">
                  <label className="form-label">PAN Number</label>
                  <input className="form-input" value={company.panNumber} onChange={e => setCompany(c => ({ ...c, panNumber: e.target.value }))} placeholder="AAAPL1234C" />
                </div>
              </div>

              <div style={{ background: 'var(--accent-light)', borderRadius: 'var(--radius-md)', padding: '12px 16px', fontSize: 13, color: 'var(--accent-dark)' }}>
                ⏳ Your company will be reviewed by our admin team within 24 hours. You'll receive an email once approved.
              </div>

              <button className="btn btn-accent w-full btn-lg" type="submit" disabled={loading}>
                {loading ? <><div className="ai-spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Submitting...</> : '🚀 Submit for approval'}
              </button>
            </form>
          )}
        </div>

        <div style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: 'var(--text-muted)' }}>
          Looking for a job? <Link to="/signup" style={{ color: 'var(--accent-dark)', textDecoration: 'none', fontWeight: 500 }}>Create a job seeker account →</Link>
        </div>
      </div>
    </div>
  );
}