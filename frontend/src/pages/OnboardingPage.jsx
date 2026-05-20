// frontend/src/pages/OnboardingPage.jsx
// Multi-step onboarding wizard for first-time job seekers
// Preserves original TalentBridge design exactly
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import SkillInput from '../components/shared/SkillInput';
import LocationDropdown from '../components/shared/LocationDropdown';

const STEPS = [
  { label: 'Personal details', icon: '👤' },
  { label: 'Academic background', icon: '🎓' },
  { label: 'Work experience', icon: '💼' },
  { label: 'Skills', icon: '⚡' },
  { label: 'Upload files', icon: '📎' },
];

export default function OnboardingPage() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Form state
  const [personal, setPersonal] = useState({
    firstName: '', middleName: '', lastName: '',
    phone: '', country: '', state: '', city: '',
  });
  const [education, setEducation] = useState([{
    degree: '', specialization: '', institution: '', cgpa: '', startDate: '', endDate: '',
  }]);
  const [experience, setExperience] = useState([{
    jobRole: '', company: '', location: '', startDate: '', endDate: '', isPresent: false, description: '',
  }]);
  const [skills, setSkills] = useState([]);
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [resume, setResume] = useState(null);
  const [uploading, setUploading] = useState(false);

  const addEducation = () => setEducation(e => [...e, { degree: '', specialization: '', institution: '', cgpa: '', startDate: '', endDate: '' }]);
  const removeEducation = (i) => setEducation(e => e.filter((_, idx) => idx !== i));
  const updateEducation = (i, field, val) => setEducation(e => e.map((ed, idx) => idx === i ? { ...ed, [field]: val } : ed));

  const addExperience = () => setExperience(e => [...e, { jobRole: '', company: '', location: '', startDate: '', endDate: '', isPresent: false, description: '' }]);
  const removeExperience = (i) => setExperience(e => e.filter((_, idx) => idx !== i));
  const updateExperience = (i, field, val) => setExperience(e => e.map((ex, idx) => idx === i ? { ...ex, [field]: val } : ex));

  const handleFileUpload = async (file, type) => {
    if (!file) return null;
    setUploading(true);
    const form = new FormData();
    form.append('file', file);
    const endpoint = type === 'photo' ? '/users/upload/photo' : '/users/upload/resume';
    const { data } = await api.post(endpoint, form, { headers: { 'Content-Type': 'multipart/form-data' } });
    setUploading(false);
    return data.url;
  };

  const handleFinish = async () => {
    setLoading(true);
    setError('');
    try {
      let photoUrl = null;
      let resumeUrl = null;
      if (profilePhoto) photoUrl = await handleFileUpload(profilePhoto, 'photo');
      if (resume) resumeUrl = await handleFileUpload(resume, 'resume');

      await api.put('/users/onboarding', {
        ...personal,
        education,
        experience,
        skills,
        profilePhoto: photoUrl,
        resume: resumeUrl,
      });
      await refreshUser();
      navigate('/dashboard');
    } catch (e) {
      setError(e.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const progress = ((step + 1) / STEPS.length) * 100;

  return (
    <div className="onboard-layout">
      {/* ─── Left Sidebar ─── */}
      <div className="onboard-side">
        <div style={{ color: '#fff' }}>
          <div className="nav-logo" style={{ color: '#fff', marginBottom: 8 }}>
            TalentBridge<span className="logo-dot">.</span>
          </div>
          <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13 }}>Set up your profile</div>
        </div>

        <div className="onboard-step-list">
          {STEPS.map((s, i) => (
            <div key={i} className={`onboard-step ${i === step ? 'active' : ''} ${i < step ? 'done' : ''}`}>
              <div className="step-num">
                {i < step ? '✓' : i + 1}
              </div>
              <div className="step-text">{s.label}</div>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 'auto', color: 'rgba(255,255,255,0.5)', fontSize: 12, paddingTop: 32 }}>
          You can always update this later in your profile settings.
        </div>
      </div>

      {/* ─── Main Content ─── */}
      <div className="onboard-main">
        {/* Progress bar */}
        <div className="step-progress">
          <div className="step-progress-fill" style={{ width: `${progress}%` }} />
        </div>

        {/* Step header */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 6 }}>
            Step {step + 1} of {STEPS.length}
          </div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 800 }}>
            {STEPS[step].icon} {STEPS[step].label}
          </h2>
        </div>

        {error && (
          <div style={{ background: 'var(--danger-light)', border: '1px solid var(--danger)', borderRadius: 'var(--radius-md)', padding: '12px 16px', color: 'var(--danger)', marginBottom: 24, fontSize: 14 }}>
            {error}
          </div>
        )}

        {/* ─── STEP 0: Personal Details ─── */}
        {step === 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="form-row-3">
              <div className="form-group">
                <label className="form-label">First name *</label>
                <input className="form-input" value={personal.firstName} onChange={e => setPersonal(p => ({ ...p, firstName: e.target.value }))} placeholder="Arjun" />
              </div>
              <div className="form-group">
                <label className="form-label">Middle name</label>
                <input className="form-input" value={personal.middleName} onChange={e => setPersonal(p => ({ ...p, middleName: e.target.value }))} placeholder="Optional" />
              </div>
              <div className="form-group">
                <label className="form-label">Last name *</label>
                <input className="form-input" value={personal.lastName} onChange={e => setPersonal(p => ({ ...p, lastName: e.target.value }))} placeholder="Sharma" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Phone number *</label>
                <input className="form-input" value={personal.phone} onChange={e => setPersonal(p => ({ ...p, phone: e.target.value }))} placeholder="+91 99999 00000" />
              </div>
            </div>
            <LocationDropdown value={personal} onChange={v => setPersonal(p => ({ ...p, ...v }))} />
          </div>
        )}

        {/* ─── STEP 1: Education ─── */}
        {step === 1 && (
          <div>
            {education.map((edu, i) => (
              <div key={i} className="card" style={{ marginBottom: 16, position: 'relative' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <div style={{ fontWeight: 700 }}>Education #{i + 1}</div>
                  {education.length > 1 && (
                    <button className="btn btn-ghost btn-sm" onClick={() => removeEducation(i)}>Remove</button>
                  )}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Degree *</label>
                      <select className="form-select" value={edu.degree} onChange={e => updateEducation(i, 'degree', e.target.value)}>
                        <option value="">Select degree</option>
                        <option>B.Tech</option><option>M.Tech</option>
                        <option>B.E.</option><option>M.E.</option>
                        <option>BCA</option><option>MCA</option>
                        <option>B.Sc</option><option>M.Sc</option>
                        <option>MBA</option><option>Ph.D</option>
                        <option>Diploma</option><option>Other</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Specialization</label>
                      <input className="form-input" value={edu.specialization} onChange={e => updateEducation(i, 'specialization', e.target.value)} placeholder="Computer Science & Engineering" />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Institution name *</label>
                    <input className="form-input" value={edu.institution} onChange={e => updateEducation(i, 'institution', e.target.value)} placeholder="Anna University, Chennai" />
                  </div>
                  <div className="form-row-3">
                    <div className="form-group">
                      <label className="form-label">CGPA / Percentage</label>
                      <input className="form-input" type="number" step="0.01" value={edu.cgpa} onChange={e => updateEducation(i, 'cgpa', e.target.value)} placeholder="8.5" />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Start year</label>
                      <input className="form-input" type="month" value={edu.startDate} onChange={e => updateEducation(i, 'startDate', e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">End year</label>
                      <input className="form-input" type="month" value={edu.endDate} onChange={e => updateEducation(i, 'endDate', e.target.value)} />
                    </div>
                  </div>
                </div>
              </div>
            ))}
            <button className="btn btn-outline" onClick={addEducation}>+ Add another degree</button>
          </div>
        )}

        {/* ─── STEP 2: Experience ─── */}
        {step === 2 && (
          <div>
            <div style={{ marginBottom: 16, padding: '12px 16px', background: 'var(--accent-light)', borderRadius: 'var(--radius-md)', fontSize: 13, color: 'var(--accent-dark)' }}>
              💡 If you're a fresher, you can skip this step.
            </div>
            {experience.map((exp, i) => (
              <div key={i} className="card" style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <div style={{ fontWeight: 700 }}>Experience #{i + 1}</div>
                  {experience.length > 1 && (
                    <button className="btn btn-ghost btn-sm" onClick={() => removeExperience(i)}>Remove</button>
                  )}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Job title *</label>
                      <input className="form-input" value={exp.jobRole} onChange={e => updateExperience(i, 'jobRole', e.target.value)} placeholder="Software Engineer" />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Company *</label>
                      <input className="form-input" value={exp.company} onChange={e => updateExperience(i, 'company', e.target.value)} placeholder="Infosys Ltd." />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Location</label>
                    <input className="form-input" value={exp.location} onChange={e => updateExperience(i, 'location', e.target.value)} placeholder="Chennai, Tamil Nadu" />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Start date</label>
                      <input className="form-input" type="month" value={exp.startDate} onChange={e => updateExperience(i, 'startDate', e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">End date</label>
                      <input className="form-input" type="month" value={exp.endDate} disabled={exp.isPresent} onChange={e => updateExperience(i, 'endDate', e.target.value)} />
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, marginTop: 6, cursor: 'pointer' }}>
                        <input type="checkbox" checked={exp.isPresent} onChange={e => updateExperience(i, 'isPresent', e.target.checked)} />
                        Currently working here
                      </label>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea className="form-textarea" value={exp.description} onChange={e => updateExperience(i, 'description', e.target.value)} placeholder="Brief summary of your role and achievements..." style={{ minHeight: 80 }} />
                  </div>
                </div>
              </div>
            ))}
            <button className="btn btn-outline" onClick={addExperience}>+ Add another role</button>
          </div>
        )}

        {/* ─── STEP 3: Skills ─── */}
        {step === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
              Add skills that best represent your expertise. Our AI will use these to match you with relevant jobs.
            </div>
            <SkillInput skills={skills} onChange={setSkills} />
            {skills.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {skills.map(skill => (
                  <div key={skill} className="skill-chip">
                    {skill}
                    <button onClick={() => setSkills(s => s.filter(sk => sk !== skill))}>×</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ─── STEP 4: Upload ─── */}
        {step === 4 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {/* Profile Photo */}
            <div className="card">
              <div style={{ fontWeight: 700, marginBottom: 12 }}>Profile photo</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>JPG or PNG, max 5MB. A photo helps recruiters recognise you.</div>
              <input
                type="file" accept="image/*"
                onChange={e => setProfilePhoto(e.target.files[0])}
                style={{ display: 'none' }} id="photo-upload"
              />
              <label htmlFor="photo-upload" className="btn btn-outline" style={{ cursor: 'pointer', display: 'inline-flex' }}>
                📷 Choose photo
              </label>
              {profilePhoto && (
                <div style={{ marginTop: 12, fontSize: 13, color: 'var(--accent-dark)' }}>
                  ✅ {profilePhoto.name} selected
                </div>
              )}
            </div>

            {/* Resume */}
            <div className="card">
              <div style={{ fontWeight: 700, marginBottom: 12 }}>Resume / CV</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
                Upload your resume as PDF. Our AI will automatically extract your skills and experience.
              </div>
              <input
                type="file" accept=".pdf"
                onChange={e => setResume(e.target.files[0])}
                style={{ display: 'none' }} id="resume-upload"
              />
              <label htmlFor="resume-upload" className="btn btn-outline" style={{ cursor: 'pointer', display: 'inline-flex' }}>
                📄 Upload resume (PDF)
              </label>
              {resume && (
                <div style={{ marginTop: 12, fontSize: 13, color: 'var(--accent-dark)' }}>
                  ✅ {resume.name} selected
                </div>
              )}
              <div style={{ marginTop: 16, padding: '12px 16px', background: 'var(--accent-light)', borderRadius: 'var(--radius-md)', fontSize: 13, color: 'var(--accent-dark)' }}>
                🤖 AI will parse your resume to auto-fill skills and improve match accuracy
              </div>
            </div>
          </div>
        )}

        {/* ─── Navigation ─── */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 40, paddingTop: 24, borderTop: '1px solid var(--border)' }}>
          <button
            className="btn btn-outline"
            onClick={() => step > 0 ? setStep(s => s - 1) : null}
            disabled={step === 0}
            style={{ opacity: step === 0 ? 0.4 : 1 }}
          >
            ← Back
          </button>

          {step < STEPS.length - 1 ? (
            <button
              className="btn btn-primary"
              onClick={() => setStep(s => s + 1)}
              disabled={step === 0 && !personal.firstName}
            >
              Continue →
            </button>
          ) : (
            <button
              className="btn btn-accent"
              onClick={handleFinish}
              disabled={loading || uploading}
            >
              {loading || uploading ? (
                <><div className="ai-spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Setting up your profile...</>
              ) : '🚀 Complete setup'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}