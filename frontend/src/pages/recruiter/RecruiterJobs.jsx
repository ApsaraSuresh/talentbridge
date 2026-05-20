// frontend/src/pages/recruiter/RecruiterJobs.jsx
import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RecruiterLayout } from '../../components/layout/AppLayout';
import api from '../../utils/api';

const EMPTY_JOB = {
  title: '', department: '', location: '', type: 'full-time',
  experienceMin: 0, experienceMax: 0, salaryMin: '', salaryMax: '',
  description: '', eligibility: '', requiredSkills: '', applyLink: '',
};

export default function RecruiterJobs() {
  const [searchParams] = useSearchParams();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(searchParams.get('new') === '1');
  const [editJob, setEditJob] = useState(null);
  const [form, setForm] = useState(EMPTY_JOB);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notif, setNotif] = useState('');

  const fetchJobs = () => {
    setLoading(true);
    api.get('/jobs', { params: { recruiter: true } })
      .then(({ data }) => setJobs(data.jobs || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchJobs(); }, []);

  const openAdd = () => { setEditJob(null); setForm(EMPTY_JOB); setError(''); setShowModal(true); };
  const openEdit = (job) => {
    setEditJob(job);
    setForm({
      ...job,
      requiredSkills: (job.requiredSkills || []).join(', '),
    });
    setError('');
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.title || !form.location) { setError('Job title and location are required.'); return; }
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        requiredSkills: form.requiredSkills.split(',').map(s => s.trim()).filter(Boolean),
        experienceMin: Number(form.experienceMin),
        experienceMax: Number(form.experienceMax),
      };
      if (editJob) {
        await api.put(`/jobs/${editJob._id}`, payload);
        showNotif('✅ Job updated successfully');
      } else {
        await api.post('/jobs', payload);
        showNotif('✅ Job posted successfully!');
      }
      setShowModal(false);
      fetchJobs();
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to save job.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (jobId) => {
    if (!window.confirm('Delete this job posting?')) return;
    await api.delete(`/jobs/${jobId}`);
    showNotif('🗑️ Job deleted');
    fetchJobs();
  };

  const toggleActive = async (job) => {
    await api.put(`/jobs/${job._id}`, { isActive: !job.isActive });
    fetchJobs();
  };

  const showNotif = (msg) => { setNotif(msg); setTimeout(() => setNotif(''), 3000); };

  return (
    <RecruiterLayout>
      {notif && <div className="notification show">{notif}</div>}

      <div className="main-content">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
          <div>
            <div className="dash-greeting">Job Postings</div>
            <div className="dash-sub">{jobs.length} job{jobs.length !== 1 ? 's' : ''} posted</div>
          </div>
          <button className="btn btn-accent" onClick={openAdd}>+ Post new job</button>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 64 }}><div className="ai-spinner" /></div>
        ) : jobs.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 64 }}>
            <div style={{ fontSize: 40, marginBottom: 16 }}>💼</div>
            <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 8 }}>No jobs posted yet</div>
            <div style={{ color: 'var(--text-muted)', marginBottom: 24 }}>Create your first job posting to start receiving applications</div>
            <button className="btn btn-accent" onClick={openAdd}>Post your first job</button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {jobs.map(job => (
              <div key={job._id} className="card" style={{ display: 'flex', gap: 16, alignItems: 'center', opacity: job.isActive ? 1 : 0.6 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}>
                    <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 17 }}>{job.title}</div>
                    <span className={`badge ${job.isActive ? 'badge-green' : 'badge-gray'}`}>{job.isActive ? 'Active' : 'Paused'}</span>
                    <span className="badge badge-gray">{job.type}</span>
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 8 }}>
                    {job.department && `${job.department} · `}{job.location}
                    {job.experienceMin !== undefined && ` · ${job.experienceMin === 0 && !job.experienceMax ? 'Fresher' : `${job.experienceMin}–${job.experienceMax || '+'}  yrs`}`}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {job.requiredSkills?.slice(0, 4).map(s => <span key={s} className="skill-chip" style={{ fontSize: 12 }}>{s}</span>)}
                    {job.requiredSkills?.length > 4 && <span className="badge badge-gray">+{job.requiredSkills.length - 4}</span>}
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, color: 'var(--brand)' }}>{job.applicantCount || 0}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>applicants</div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn btn-outline btn-sm" onClick={() => openEdit(job)}>✏️ Edit</button>
                    <button className="btn btn-outline btn-sm" onClick={() => toggleActive(job)}>{job.isActive ? '⏸ Pause' : '▶ Resume'}</button>
                    <button className="btn btn-sm" style={{ background: 'var(--danger-light)', color: 'var(--danger)', border: 'none', cursor: 'pointer', borderRadius: 'var(--radius-md)', padding: '6px 10px' }} onClick={() => handleDelete(job._id)}>🗑</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ─── Add/Edit Job Modal ─── */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()} style={{ maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="modal-header">
              <div className="modal-title">{editJob ? '✏️ Edit job' : '+ Post a job'}</div>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>

            {error && <div style={{ background: 'var(--danger-light)', borderRadius: 'var(--radius-md)', padding: '10px 14px', color: 'var(--danger)', fontSize: 13, marginBottom: 16 }}>{error}</div>}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Job title *</label>
                  <input className="form-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Senior React Developer" />
                </div>
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input className="form-input" value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} placeholder="Engineering" />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Location *</label>
                  <input className="form-input" value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="Chennai, Tamil Nadu / Remote" />
                </div>
                <div className="form-group">
                  <label className="form-label">Job type</label>
                  <select className="form-select" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                    <option value="full-time">Full-time</option>
                    <option value="part-time">Part-time</option>
                    <option value="contract">Contract</option>
                    <option value="internship">Internship</option>
                    <option value="remote">Remote</option>
                  </select>
                </div>
              </div>

              <div className="form-row-3">
                <div className="form-group">
                  <label className="form-label">Min experience (yrs)</label>
                  <input className="form-input" type="number" min="0" value={form.experienceMin} onChange={e => setForm(f => ({ ...f, experienceMin: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Max experience (yrs)</label>
                  <input className="form-input" type="number" min="0" value={form.experienceMax} onChange={e => setForm(f => ({ ...f, experienceMax: e.target.value }))} placeholder="0 = any" />
                </div>
                <div className="form-group">
                  <label className="form-label">Salary range</label>
                  <input className="form-input" value={form.salaryMax} onChange={e => setForm(f => ({ ...f, salaryMax: e.target.value }))} placeholder="e.g. ₹6–10 LPA" />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Required skills (comma-separated)</label>
                <input className="form-input" value={form.requiredSkills} onChange={e => setForm(f => ({ ...f, requiredSkills: e.target.value }))} placeholder="React, Node.js, MongoDB, REST API" />
              </div>

              <div className="form-group">
                <label className="form-label">Job description</label>
                <textarea className="form-textarea" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Describe the role, responsibilities, and what a typical day looks like..." style={{ minHeight: 120 }} />
              </div>

              <div className="form-group">
                <label className="form-label">Eligibility criteria</label>
                <textarea className="form-textarea" value={form.eligibility} onChange={e => setForm(f => ({ ...f, eligibility: e.target.value }))} placeholder="B.Tech/B.E. in CS/IT with 60%+, 2024/2025 batch..." style={{ minHeight: 80 }} />
              </div>

              <div className="form-group">
                <label className="form-label">External apply link</label>
                <input className="form-input" value={form.applyLink} onChange={e => setForm(f => ({ ...f, applyLink: e.target.value }))} placeholder="https://careers.yourcompany.com/job/..." />
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>Applicants will be redirected here after clicking "Apply"</div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
              <button className="btn btn-accent" onClick={handleSave} disabled={saving}>
                {saving ? <><div className="ai-spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Saving...</> : (editJob ? '💾 Update job' : '🚀 Post job')}
              </button>
              <button className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </RecruiterLayout>
  );
}