// frontend/src/pages/seeker/SeekerProfile.jsx
// Always fetches fresh profile data from GET /api/users/profile
// so data saved during onboarding is always visible on re-login.
import { useState, useEffect, useRef } from 'react';
import { SeekerLayout } from '../../components/layout/AppLayout';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import SkillInput from '../../components/shared/SkillInput';

const STATUS_CONFIG = {
  pending:  { badge: 'badge-amber', label: 'Pending',  icon: '⏳' },
  viewed:   { badge: 'badge-blue',  label: 'Viewed',   icon: '👁️' },
  accepted: { badge: 'badge-green', label: 'Accepted', icon: '✅' },
  rejected: { badge: 'badge-red',   label: 'Rejected', icon: '❌' },
};

export default function SeekerProfile() {
  const { refreshUser } = useAuth();
  const [tab, setTab]           = useState('profile');
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving]     = useState(false);
  const [notif, setNotif]       = useState('');
  const [profileData, setProfileData] = useState(null);   // fresh from API
  const [profileLoading, setProfileLoading] = useState(true);
  const [applications, setApplications]     = useState([]);
  const [appsLoading, setAppsLoading]       = useState(false);
  const fileRef = useRef();

  // Form state (mirrors profileData when editing)
  const [form, setForm] = useState({
    firstName: '', middleName: '', lastName: '',
    phone: '', country: '', state: '', city: '',
    skills: [], education: [], experience: [],
  });

  // ─── Fetch full profile from API on mount ───────────────────────────────
  useEffect(() => {
    setProfileLoading(true);
    api.get('/users/profile')
      .then(({ data }) => {
        setProfileData(data.user);
        setForm({
          firstName:  data.user.firstName  || '',
          middleName: data.user.middleName || '',
          lastName:   data.user.lastName   || '',
          phone:      data.user.phone      || '',
          country:    data.user.country    || '',
          state:      data.user.state      || '',
          city:       data.user.city       || '',
          skills:     data.user.skills     || [],
          education:  data.user.education  || [],
          experience: data.user.experience || [],
        });
      })
      .catch(err => console.error('Profile fetch error:', err))
      .finally(() => setProfileLoading(false));
  }, []);

  useEffect(() => {
    if (tab === 'applications') {
      setAppsLoading(true);
      api.get('/applications/my')
        .then(({ data }) => setApplications(data.applications || []))
        .finally(() => setAppsLoading(false));
    }
  }, [tab]);

  const showNotif = (msg) => { setNotif(msg); setTimeout(() => setNotif(''), 3500); };

  const saveProfile = async () => {
    setSaving(true);
    try {
      const { data } = await api.put('/users/profile', form);
      setProfileData(data.user);
      setForm({
        firstName:  data.user.firstName  || '',
        middleName: data.user.middleName || '',
        lastName:   data.user.lastName   || '',
        phone:      data.user.phone      || '',
        country:    data.user.country    || '',
        state:      data.user.state      || '',
        city:       data.user.city       || '',
        skills:     data.user.skills     || [],
        education:  data.user.education  || [],
        experience: data.user.experience || [],
      });
      setEditMode(false);
      refreshUser(); // also update auth context
      showNotif('✅ Profile updated successfully');
    } catch {
      showNotif('❌ Failed to save. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const { data } = await api.post('/users/upload/photo', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      await api.put('/users/profile', { profilePhoto: data.url });
      setProfileData(p => ({ ...p, profilePhoto: data.url }));
      refreshUser();
      showNotif('✅ Photo updated');
    } catch { showNotif('❌ Photo upload failed'); }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      showNotif('⏳ Uploading and parsing resume...');
      const { data } = await api.post('/users/upload/resume', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setProfileData(p => ({ ...p, resume: data.url, parsedSkills: data.parsedSkills }));
      showNotif(`✅ Resume uploaded! AI found ${data.parsedSkills?.length || 0} skills`);
    } catch { showNotif('❌ Resume upload failed'); }
  };

  // Education helpers
  const addEducation    = () => setForm(f => ({ ...f, education: [...f.education, { degree:'', specialization:'', institution:'', cgpa:'', startDate:'', endDate:'' }] }));
  const updateEdu       = (i, field, val) => setForm(f => ({ ...f, education: f.education.map((e, idx) => idx===i ? {...e,[field]:val} : e) }));
  const removeEdu       = (i) => setForm(f => ({ ...f, education: f.education.filter((_,idx) => idx!==i) }));

  // Experience helpers
  const addExperience   = () => setForm(f => ({ ...f, experience: [...f.experience, { jobRole:'', company:'', location:'', startDate:'', endDate:'', isPresent:false, description:'' }] }));
  const updateExp       = (i, field, val) => setForm(f => ({ ...f, experience: f.experience.map((e, idx) => idx===i ? {...e,[field]:val} : e) }));
  const removeExp       = (i) => setForm(f => ({ ...f, experience: f.experience.filter((_,idx) => idx!==i) }));

  const p = profileData; // shorthand
  const initials = p ? `${p.firstName?.[0]||''}${p.lastName?.[0]||''}`.toUpperCase() || p.email?.[0]?.toUpperCase() : '?';

  const TABS = [
    { id: 'profile',      label: '👤 Profile' },
    { id: 'applications', label: '📨 Applications' },
    { id: 'resume',       label: '📄 Resume' },
  ];

  if (profileLoading) return (
    <SeekerLayout>
      <div className="main-content" style={{ display:'flex', justifyContent:'center', alignItems:'center', minHeight:400 }}>
        <div className="ai-spinner" />
      </div>
    </SeekerLayout>
  );

  return (
    <SeekerLayout>
      <div className="main-content">
        {/* Toast */}
        {notif && (
          <div className="notification show" style={{ position:'fixed', bottom:24, right:24 }}>
            <span>{notif}</span>
          </div>
        )}

        {/* Profile Header Card */}
        <div className="card" style={{ padding:0, overflow:'hidden', marginBottom:24 }}>
          <div className="profile-banner" />
          <div className="profile-body">
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
              <div style={{ position:'relative', display:'inline-block' }}>
                <div className="profile-avatar-lg" style={{ marginTop:-68, marginBottom:12 }}>
                  {p?.profilePhoto
                    ? <img src={p.profilePhoto} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                    : initials}
                </div>
                <button onClick={() => fileRef.current?.click()}
                  style={{ position:'absolute', bottom:16, right:-4, width:26, height:26, background:'var(--accent)', border:'2px solid white', borderRadius:'50%', cursor:'pointer', fontSize:12, display:'flex', alignItems:'center', justifyContent:'center' }}
                  title="Change photo">📷</button>
              </div>
              {!editMode && (
                <button className="btn btn-outline" onClick={() => setEditMode(true)} style={{ marginTop:8 }}>✏️ Edit profile</button>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" style={{ display:'none' }} onChange={handlePhotoUpload} />

            <div className="profile-name">{p?.firstName} {p?.lastName}</div>
            <div className="profile-title-text">
              {p?.experience?.[0]?.jobRole || 'Job Seeker'}
              {(p?.city || p?.country) && ` · ${[p.city, p.country].filter(Boolean).join(', ')}`}
            </div>
            <div style={{ display:'flex', gap:8, marginTop:10, flexWrap:'wrap' }}>
              {(p?.skills||[]).slice(0,6).map(s => <span key={s} className="skill-chip">{s}</span>)}
              {(p?.skills?.length||0) > 6 && <span className="badge badge-gray">+{p.skills.length-6}</span>}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display:'flex', gap:4, marginBottom:24, borderBottom:'1px solid var(--border)' }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              style={{ padding:'10px 20px', background:'none', border:'none', cursor:'pointer', fontWeight: tab===t.id ? 700 : 500, color: tab===t.id ? 'var(--brand)' : 'var(--text-secondary)', borderBottom: tab===t.id ? '2px solid var(--brand)' : '2px solid transparent', fontSize:14, fontFamily:'var(--font-body)' }}>
              {t.label}
            </button>
          ))}
        </div>

        {/* ══ TAB: PROFILE ══ */}
        {tab === 'profile' && (
          <div style={{ display:'flex', flexDirection:'column', gap:20 }}>

            {/* Personal info */}
            <div className="card">
              <div style={{ fontWeight:700, fontSize:16, marginBottom:16 }}>Personal information</div>
              {editMode ? (
                <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">First name</label>
                      <input className="form-input" value={form.firstName} onChange={e => setForm(f => ({...f, firstName:e.target.value}))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last name</label>
                      <input className="form-input" value={form.lastName} onChange={e => setForm(f => ({...f, lastName:e.target.value}))} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-input" value={form.phone} onChange={e => setForm(f => ({...f, phone:e.target.value}))} />
                  </div>
                  <div className="form-row-3">
                    <div className="form-group"><label className="form-label">Country</label><input className="form-input" value={form.country} onChange={e => setForm(f => ({...f, country:e.target.value}))} /></div>
                    <div className="form-group"><label className="form-label">State</label><input className="form-input" value={form.state} onChange={e => setForm(f => ({...f, state:e.target.value}))} /></div>
                    <div className="form-group"><label className="form-label">City</label><input className="form-input" value={form.city} onChange={e => setForm(f => ({...f, city:e.target.value}))} /></div>
                  </div>
                </div>
              ) : (
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'8px 24px' }}>
                  {[
                    ['Name',     `${p?.firstName||''} ${p?.lastName||''}`.trim() || '—'],
                    ['Email',    p?.email || '—'],
                    ['Phone',    p?.phone || '—'],
                    ['Location', [p?.city, p?.state, p?.country].filter(Boolean).join(', ') || '—'],
                  ].map(([label, val]) => (
                    <div key={label}>
                      <div style={{ fontSize:12, color:'var(--text-muted)', marginBottom:2 }}>{label}</div>
                      <div style={{ fontWeight:500 }}>{val}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Skills */}
            <div className="card">
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
                <div style={{ fontWeight:700, fontSize:16 }}>Skills</div>
                {!editMode && <button className="btn btn-outline btn-sm" onClick={() => setEditMode(true)}>Edit</button>}
              </div>
              {editMode ? (
                <>
                  <SkillInput skills={form.skills} onChange={s => setForm(f => ({...f, skills:s}))} />
                  <div style={{ display:'flex', flexWrap:'wrap', gap:8, marginTop:12 }}>
                    {form.skills.map(skill => (
                      <div key={skill} className="skill-chip">
                        {skill}
                        <button onClick={() => setForm(f => ({...f, skills:f.skills.filter(s=>s!==skill)}))}>×</button>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
                  {(p?.skills||[]).length === 0
                    ? <span style={{ color:'var(--text-muted)', fontSize:13 }}>No skills added yet</span>
                    : (p.skills||[]).map(s => <span key={s} className="skill-chip">{s}</span>)}
                </div>
              )}
            </div>

            {/* Education */}
            <div className="card">
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
                <div style={{ fontWeight:700, fontSize:16 }}>Education</div>
                {editMode && <button className="btn btn-outline btn-sm" onClick={addEducation}>+ Add</button>}
              </div>
              {editMode ? (
                form.education.map((edu, i) => (
                  <div key={i} style={{ border:'1px solid var(--border)', borderRadius:'var(--radius-md)', padding:16, marginBottom:12 }}>
                    <div style={{ display:'flex', justifyContent:'space-between', marginBottom:12 }}>
                      <div style={{ fontWeight:600, fontSize:13 }}>Degree #{i+1}</div>
                      <button className="btn btn-ghost btn-sm" style={{ color:'var(--danger)' }} onClick={() => removeEdu(i)}>Remove</button>
                    </div>
                    <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                      <div className="form-row">
                        <div className="form-group">
                          <label className="form-label">Degree</label>
                          <select className="form-select" value={edu.degree} onChange={e => updateEdu(i,'degree',e.target.value)}>
                            <option value="">Select</option>
                            {['B.Tech','M.Tech','B.E.','M.E.','BCA','MCA','B.Sc','M.Sc','MBA','Ph.D','Diploma','Other'].map(d=><option key={d}>{d}</option>)}
                          </select>
                        </div>
                        <div className="form-group">
                          <label className="form-label">Specialization</label>
                          <input className="form-input" value={edu.specialization||''} onChange={e => updateEdu(i,'specialization',e.target.value)} />
                        </div>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Institution</label>
                        <input className="form-input" value={edu.institution||''} onChange={e => updateEdu(i,'institution',e.target.value)} />
                      </div>
                      <div className="form-row">
                        <div className="form-group"><label className="form-label">CGPA</label><input className="form-input" type="number" step="0.01" value={edu.cgpa||''} onChange={e => updateEdu(i,'cgpa',e.target.value)} /></div>
                        <div className="form-group"><label className="form-label">Graduation year</label><input className="form-input" type="month" value={edu.endDate?.substring?.(0,7)||''} onChange={e => updateEdu(i,'endDate',e.target.value)} /></div>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                (p?.education||[]).length === 0
                  ? <div style={{ color:'var(--text-muted)', fontSize:13 }}>No education added</div>
                  : (p.education||[]).map((edu, i) => (
                    <div key={i} style={{ display:'flex', gap:12, padding:'12px 0', borderTop: i>0 ? '1px solid var(--border)' : 'none', alignItems:'flex-start' }}>
                      <div style={{ width:40, height:40, background:'var(--accent-light)', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, flexShrink:0 }}>🎓</div>
                      <div>
                        <div style={{ fontWeight:700 }}>{edu.degree}{edu.specialization ? ` — ${edu.specialization}` : ''}</div>
                        <div style={{ color:'var(--text-muted)', fontSize:13 }}>{edu.institution}</div>
                        {edu.cgpa && <div style={{ fontSize:12, marginTop:2 }}>CGPA: {edu.cgpa}</div>}
                      </div>
                    </div>
                  ))
              )}
            </div>

            {/* Experience */}
            <div className="card">
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
                <div style={{ fontWeight:700, fontSize:16 }}>Work experience</div>
                {editMode && <button className="btn btn-outline btn-sm" onClick={addExperience}>+ Add</button>}
              </div>
              {editMode ? (
                form.experience.map((exp, i) => (
                  <div key={i} style={{ border:'1px solid var(--border)', borderRadius:'var(--radius-md)', padding:16, marginBottom:12 }}>
                    <div style={{ display:'flex', justifyContent:'space-between', marginBottom:12 }}>
                      <div style={{ fontWeight:600, fontSize:13 }}>Role #{i+1}</div>
                      <button className="btn btn-ghost btn-sm" style={{ color:'var(--danger)' }} onClick={() => removeExp(i)}>Remove</button>
                    </div>
                    <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                      <div className="form-row">
                        <div className="form-group"><label className="form-label">Job title</label><input className="form-input" value={exp.jobRole||''} onChange={e => updateExp(i,'jobRole',e.target.value)} /></div>
                        <div className="form-group"><label className="form-label">Company</label><input className="form-input" value={exp.company||''} onChange={e => updateExp(i,'company',e.target.value)} /></div>
                      </div>
                      <div className="form-group"><label className="form-label">Location</label><input className="form-input" value={exp.location||''} onChange={e => updateExp(i,'location',e.target.value)} /></div>
                      <div className="form-row">
                        <div className="form-group"><label className="form-label">Start date</label><input className="form-input" type="month" value={exp.startDate?.substring?.(0,7)||''} onChange={e => updateExp(i,'startDate',e.target.value)} /></div>
                        <div className="form-group">
                          <label className="form-label">End date</label>
                          <input className="form-input" type="month" value={exp.endDate?.substring?.(0,7)||''} disabled={exp.isPresent} onChange={e => updateExp(i,'endDate',e.target.value)} />
                          <label style={{ fontSize:12, display:'flex', gap:6, marginTop:4, cursor:'pointer' }}>
                            <input type="checkbox" checked={!!exp.isPresent} onChange={e => updateExp(i,'isPresent',e.target.checked)} /> Present
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                (p?.experience||[]).length === 0
                  ? <div style={{ color:'var(--text-muted)', fontSize:13 }}>No experience added — great for freshers!</div>
                  : (p.experience||[]).map((exp, i) => (
                    <div key={i} style={{ display:'flex', gap:12, padding:'12px 0', borderTop: i>0 ? '1px solid var(--border)' : 'none' }}>
                      <div style={{ width:40, height:40, background:'var(--surface)', border:'1px solid var(--border)', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, flexShrink:0 }}>💼</div>
                      <div>
                        <div style={{ fontWeight:700 }}>{exp.jobRole}</div>
                        <div style={{ color:'var(--text-muted)', fontSize:13 }}>{exp.company}{exp.location ? ` · ${exp.location}` : ''}</div>
                        <div style={{ fontSize:12, color:'var(--text-muted)', marginTop:2 }}>
                          {exp.startDate && new Date(exp.startDate).toLocaleDateString('en-IN',{month:'short',year:'numeric'})}
                          {' — '}
                          {exp.isPresent ? 'Present' : (exp.endDate && new Date(exp.endDate).toLocaleDateString('en-IN',{month:'short',year:'numeric'}))}
                        </div>
                      </div>
                    </div>
                  ))
              )}
            </div>

            {/* Save/Cancel */}
            {editMode && (
              <div style={{ display:'flex', gap:12 }}>
                <button className="btn btn-accent" onClick={saveProfile} disabled={saving}>
                  {saving ? <><div className="ai-spinner" style={{ width:16,height:16,borderWidth:2 }} /> Saving...</> : '💾 Save changes'}
                </button>
                <button className="btn btn-outline" onClick={() => { setEditMode(false); }}>Cancel</button>
              </div>
            )}
          </div>
        )}

        {/* ══ TAB: APPLICATIONS ══ */}
        {tab === 'applications' && (
          <div>
            {appsLoading ? (
              <div style={{ display:'flex', justifyContent:'center', padding:48 }}><div className="ai-spinner" /></div>
            ) : applications.length === 0 ? (
              <div className="card" style={{ textAlign:'center', padding:48 }}>
                <div style={{ fontSize:32, marginBottom:12 }}>📭</div>
                <div style={{ fontWeight:600, marginBottom:8 }}>No applications yet</div>
                <div style={{ color:'var(--text-muted)', fontSize:13 }}>Start applying to jobs to track your status here</div>
              </div>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                {applications.map(app => {
                  const cfg = STATUS_CONFIG[app.status] || STATUS_CONFIG.pending;
                  return (
                    <div key={app._id} className="card" style={{ padding:16, display:'flex', gap:16, alignItems:'center' }}>
                      <div style={{ width:44, height:44, background:'var(--surface)', border:'1px solid var(--border)', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize:16, flexShrink:0 }}>
                        {app.job?.company?.name?.[0] || 'C'}
                      </div>
                      <div style={{ flex:1 }}>
                        <div style={{ fontWeight:700 }}>{app.job?.title || 'Job Position'}</div>
                        <div style={{ fontSize:13, color:'var(--text-muted)' }}>{app.job?.company?.name}{app.job?.location ? ` · ${app.job.location}` : ''}</div>
                        <div style={{ fontSize:12, color:'var(--text-muted)', marginTop:2 }}>
                          Applied {new Date(app.appliedAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}
                        </div>
                      </div>
                      {app.matchScore != null && (
                        <div style={{ textAlign:'center', marginRight:8 }}>
                          <div style={{ fontFamily:'var(--font-display)', fontWeight:800, fontSize:18, color:'var(--accent-dark)' }}>{app.matchScore}%</div>
                          <div style={{ fontSize:11, color:'var(--text-muted)' }}>match</div>
                        </div>
                      )}
                      <span className={`badge ${cfg.badge}`}>{cfg.icon} {cfg.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ══ TAB: RESUME ══ */}
        {tab === 'resume' && (
          <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
            <div className="card">
              <div style={{ fontWeight:700, fontSize:16, marginBottom:16 }}>Resume / CV</div>
              {p?.resume ? (
                <div>
                  <div style={{ display:'flex', alignItems:'center', gap:12, padding:'14px 16px', background:'var(--accent-light)', borderRadius:'var(--radius-md)', marginBottom:16 }}>
                    <span style={{ fontSize:24 }}>📄</span>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:600 }}>Current resume</div>
                      <div style={{ fontSize:12, color:'var(--text-muted)' }}>PDF uploaded</div>
                    </div>
                    <a href={p.resume} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">View</a>
                  </div>
                  {(p?.parsedSkills||[]).length > 0 && (
                    <div>
                      <div style={{ fontSize:13, color:'var(--text-muted)', marginBottom:8 }}>🤖 Skills extracted by AI</div>
                      <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
                        {p.parsedSkills.map(s => <span key={s} className="skill-chip">{s}</span>)}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ textAlign:'center', padding:32, color:'var(--text-muted)' }}>
                  <div style={{ fontSize:32, marginBottom:8 }}>📄</div>
                  <div style={{ marginBottom:16 }}>No resume uploaded yet</div>
                </div>
              )}
              <label htmlFor="resume-reupload" className="btn btn-primary" style={{ cursor:'pointer', display:'inline-flex', marginTop:8 }}>
                {p?.resume ? '🔄 Replace resume' : '⬆️ Upload resume'}
              </label>
              <input id="resume-reupload" type="file" accept=".pdf" style={{ display:'none' }} onChange={handleResumeUpload} />
              <div style={{ fontSize:12, color:'var(--text-muted)', marginTop:8 }}>PDF only · Max 5MB · AI parses skills automatically</div>
            </div>
          </div>
        )}
      </div>
    </SeekerLayout>
  );
}