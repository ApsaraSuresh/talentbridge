// frontend/src/pages/recruiter/RecruiterProfile.jsx
import { useState, useEffect, useRef } from 'react';
import { RecruiterLayout } from '../../components/layout/AppLayout';
import api from '../../utils/api';

export default function RecruiterProfile() {
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notif, setNotif] = useState('');
  const [form, setForm] = useState({});
  const logoRef = useRef();

  const showNotif = (msg) => { setNotif(msg); setTimeout(() => setNotif(''), 3000); };

  useEffect(() => {
    api.get('/companies/my')
      .then(({ data }) => {
        setCompany(data.company);
        setForm(data.company || {});
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data } = await api.put(`/companies/${company._id}`, form);
      setCompany(data.company);
      setForm(data.company);
      setEditMode(false);
      showNotif('✅ Company profile updated');
    } catch {
      showNotif('❌ Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      showNotif('⏳ Uploading logo...');
      const { data } = await api.post(`/companies/${company._id}/logo`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setCompany(c => ({ ...c, logo: data.url }));
      showNotif('✅ Logo updated');
    } catch {
      showNotif('❌ Logo upload failed');
    }
  };

  const STATUS_MAP = {
    pending:  { badge: 'badge-amber', label: '⏳ Pending admin approval', desc: 'Your company is under review. Typically takes 24 hours.' },
    approved: { badge: 'badge-green', label: '✅ Verified company', desc: 'Your company is approved and active on the platform.' },
    rejected: { badge: 'badge-red',   label: '❌ Approval rejected', desc: company?.adminNote || 'Please update your details and contact support.' },
  };

  if (loading) return <RecruiterLayout><div style={{ display:'flex',justifyContent:'center',padding:64 }}><div className="ai-spinner" /></div></RecruiterLayout>;

  if (!company) return (
    <RecruiterLayout>
      <div className="main-content" style={{ textAlign: 'center', padding: 64 }}>
        <div style={{ fontSize: 40, marginBottom: 16 }}>🏢</div>
        <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 8 }}>No company registered</div>
        <div style={{ color: 'var(--text-muted)', marginBottom: 24 }}>Complete your company registration to start hiring.</div>
        <a href="/recruiter-registration" className="btn btn-accent">Register company</a>
      </div>
    </RecruiterLayout>
  );

  const statusInfo = STATUS_MAP[company.status] || STATUS_MAP.pending;

  return (
    <RecruiterLayout>
      {notif && <div className="notification show">{notif}</div>}

      <div className="main-content">
        {/* ─── Status Banner ─── */}
        <div style={{ background: company.status === 'approved' ? 'var(--accent-light)' : company.status === 'rejected' ? 'var(--danger-light)' : 'var(--gold-light)', border: `1px solid ${company.status === 'approved' ? 'rgba(0,200,150,0.3)' : company.status === 'rejected' ? 'var(--danger)' : 'var(--gold)'}`, borderRadius: 'var(--radius-md)', padding: '12px 20px', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 14 }}>{statusInfo.label}</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>{statusInfo.desc}</div>
          </div>
          <span className={`badge ${statusInfo.badge}`}>{company.status}</span>
        </div>

        {/* ─── Company Profile Card ─── */}
        <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 24 }}>
          <div style={{ height: 100, background: 'linear-gradient(135deg, var(--brand) 0%, var(--brand-mid) 100%)' }} />
          <div style={{ padding: '0 28px 28px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 20 }}>
              <div style={{ position: 'relative', marginTop: -40 }}>
                <div style={{ width: 80, height: 80, borderRadius: 12, background: '#fff', border: '3px solid #fff', boxShadow: 'var(--shadow-md)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 28, color: 'var(--brand)' }}>
                  {company.logo ? <img src={company.logo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : company.name?.[0] || 'C'}
                </div>
                <button onClick={() => logoRef.current?.click()} style={{ position: 'absolute', bottom: -4, right: -4, width: 24, height: 24, background: 'var(--accent)', border: '2px solid white', borderRadius: '50%', cursor: 'pointer', fontSize: 11, display: 'flex', alignItems: 'center', justifyContent: 'center' }} title="Change logo">📷</button>
                <input ref={logoRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleLogoUpload} />
              </div>
              {!editMode && (
                <button className="btn btn-outline" onClick={() => setEditMode(true)}>✏️ Edit profile</button>
              )}
            </div>

            {editMode ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Company name</label><input className="form-input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
                  <div className="form-group"><label className="form-label">Industry</label><select className="form-select" value={form.industry || ''} onChange={e => setForm(f => ({ ...f, industry: e.target.value }))}><option value="">Select</option>{['Information Technology','Software Product','BPO / ITES','Banking & Finance','Healthcare','E-commerce','Manufacturing','Education','Consulting','Other'].map(i => <option key={i}>{i}</option>)}</select></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Website</label><input className="form-input" type="url" value={form.website || ''} onChange={e => setForm(f => ({ ...f, website: e.target.value }))} placeholder="https://" /></div>
                  <div className="form-group"><label className="form-label">Company size</label><select className="form-select" value={form.size || ''} onChange={e => setForm(f => ({ ...f, size: e.target.value }))}><option value="">Select</option>{['1–10','11–50','51–200','201–500','500–1000','1000+'].map(s => <option key={s}>{s}</option>)}</select></div>
                </div>
                <div className="form-group"><label className="form-label">Headquarters</label><input className="form-input" value={form.headquarters || ''} onChange={e => setForm(f => ({ ...f, headquarters: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
                <div style={{ display: 'flex', gap: 12 }}>
                  <button className="btn btn-accent" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : '💾 Save'}</button>
                  <button className="btn btn-outline" onClick={() => { setEditMode(false); setForm(company); }}>Cancel</button>
                </div>
              </div>
            ) : (
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800 }}>{company.name}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: 14, margin: '4px 0 12px' }}>{company.industry} · {company.headquarters}</div>
                {company.website && <a href={company.website} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-dark)', fontSize: 13, textDecoration: 'none' }}>🌐 {company.website}</a>}
                <div style={{ display: 'flex', gap: 16, margin: '12px 0' }}>
                  {company.size && <span className="badge badge-gray">👥 {company.size} employees</span>}
                  {company.plan && <span className={`badge ${company.plan === 'pro' ? 'badge-brand' : 'badge-amber'}`}>💎 {company.plan === 'pro' ? 'Pro' : 'Starter'} Plan</span>}
                </div>
                {company.description && <div style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7 }}>{company.description}</div>}
              </div>
            )}
          </div>
        </div>

        {/* ─── Legal Verification ─── */}
        <div className="card">
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 16 }}>Legal verification</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 24px' }}>
            {[
              ['GSTIN', company.gstin || 'Not provided'],
              ['PAN Number', company.panNumber || 'Not provided'],
            ].map(([label, val]) => (
              <div key={label}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 2 }}>{label}</div>
                <div style={{ fontWeight: 500, fontFamily: 'monospace', fontSize: 14 }}>{val}</div>
              </div>
            ))}
          </div>
          {company.status === 'rejected' && (
            <div style={{ marginTop: 16, padding: '12px 16px', background: 'var(--danger-light)', borderRadius: 'var(--radius-md)', fontSize: 13, color: 'var(--danger)' }}>
              <strong>Rejection reason:</strong> {company.adminNote || 'Please contact support for details.'}
            </div>
          )}
        </div>
      </div>
    </RecruiterLayout>
  );
}