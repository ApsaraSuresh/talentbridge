// frontend/src/pages/recruiter/RecruiterCandidates.jsx
import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { RecruiterLayout } from '../../components/layout/AppLayout';
import api from '../../utils/api';

export default function RecruiterCandidates() {
  const { jobId: urlJobId } = useParams();
  const [jobs, setJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState(urlJobId || '');
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(new Set());
  const [exporting, setExporting] = useState(false);
  const [contactModal, setContactModal] = useState(null);
  const [notif, setNotif] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    api.get('/jobs', { params: { recruiter: true } })
      .then(({ data }) => {
        setJobs(data.jobs || []);
        if (!selectedJob && data.jobs?.length > 0) setSelectedJob(data.jobs[0]._id);
      });
  }, []);

  useEffect(() => {
    if (!selectedJob) return;
    setLoading(true);
    api.get(`/applications/job/${selectedJob}`)
      .then(({ data }) => setCandidates(data.applications || []))
      .finally(() => setLoading(false));
  }, [selectedJob]);

  const showNotif = (msg) => { setNotif(msg); setTimeout(() => setNotif(''), 3000); };

  const updateStatus = async (appId, status) => {
    await api.put(`/applications/${appId}/status`, { status });
    setCandidates(c => c.map(app => app._id === appId ? { ...app, status } : app));
    showNotif(`✅ Candidate ${status}`);
    // If accepted, auto-fetch contact
    if (status === 'accepted') {
      const res = await api.get(`/applications/${appId}/contact`).catch(() => null);
      if (res?.data) setContactModal(res.data);
    }
  };

  const exportExcel = async () => {
    setExporting(true);
    try {
      const ids = selected.size > 0 ? Array.from(selected) : candidates.map(c => c._id);
      const res = await api.get(`/applications/job/${selectedJob}/export`, {
        params: { ids: ids.join(',') },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `candidates-${selectedJob}.xlsx`;
      a.click();
      showNotif('✅ Excel exported!');
    } finally {
      setExporting(false);
    }
  };

  const toggleSelect = (id) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const STATUS_CONFIG = {
    pending:  { badge: 'badge-amber', label: 'Pending' },
    viewed:   { badge: 'badge-blue',  label: 'Viewed' },
    accepted: { badge: 'badge-green', label: 'Accepted' },
    rejected: { badge: 'badge-red',   label: 'Rejected' },
  };

  const getMatchColor = (score) => score >= 75 ? 'var(--accent)' : score >= 50 ? 'var(--gold)' : 'var(--danger)';

  const filteredCandidates = filterStatus === 'all'
    ? candidates
    : candidates.filter(c => c.status === filterStatus);

  return (
    <RecruiterLayout>
      {notif && <div className="notification show">{notif}</div>}

      {/* Contact Modal */}
      {contactModal && (
        <div className="modal-overlay" onClick={() => setContactModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">✅ Candidate Accepted</div>
              <button className="modal-close" onClick={() => setContactModal(null)}>✕</button>
            </div>
            <div style={{ background: 'var(--accent-light)', borderRadius: 'var(--radius-md)', padding: 20, marginBottom: 20 }}>
              <div style={{ fontWeight: 700, marginBottom: 4 }}>{contactModal.name}</div>
              {contactModal.email && <div style={{ fontSize: 14 }}>📧 <a href={`mailto:${contactModal.email}`} style={{ color: 'var(--accent-dark)' }}>{contactModal.email}</a></div>}
              {contactModal.phone && <div style={{ fontSize: 14, marginTop: 4 }}>📞 {contactModal.phone}</div>}
            </div>
            <button className="btn btn-primary w-full" onClick={() => setContactModal(null)}>Done</button>
          </div>
        </div>
      )}

      <div className="main-content">
        <div className="dash-header">
          <div className="dash-greeting">Candidates</div>
          <div className="dash-sub">Review and manage applicants</div>
        </div>

        {/* Controls */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 24, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            className="form-select"
            style={{ maxWidth: 320 }}
            value={selectedJob}
            onChange={e => setSelectedJob(e.target.value)}
          >
            <option value="">Select a job posting</option>
            {jobs.map(j => <option key={j._id} value={j._id}>{j.title} ({j.applicantCount || 0} applicants)</option>)}
          </select>

          <div style={{ display: 'flex', gap: 6 }}>
            {['all', 'pending', 'viewed', 'accepted', 'rejected'].map(s => (
              <button key={s} className={`btn btn-sm ${filterStatus === s ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setFilterStatus(s)}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>

          <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
            {selected.size > 0 && (
              <span className="badge badge-brand">{selected.size} selected</span>
            )}
            <button className="btn btn-outline btn-sm" onClick={exportExcel} disabled={exporting || !selectedJob}>
              {exporting ? '⏳ Exporting...' : '📊 Export Excel'}
            </button>
          </div>
        </div>

        {/* Candidates list */}
        {!selectedJob ? (
          <div className="card" style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>👥</div>
            <div>Select a job posting to view candidates</div>
          </div>
        ) : loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 64 }}><div className="ai-spinner" /></div>
        ) : filteredCandidates.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>📭</div>
            <div>No candidates {filterStatus !== 'all' ? `with status "${filterStatus}"` : 'yet'}</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {filteredCandidates.map(app => {
              const cfg = STATUS_CONFIG[app.status] || STATUS_CONFIG.pending;
              const seeker = app.seeker || {};
              const initials = `${seeker.firstName?.[0] || ''}${seeker.lastName?.[0] || ''}`.toUpperCase() || '?';
              return (
                <div key={app._id} className="candidate-card" style={{ opacity: app.status === 'rejected' ? 0.7 : 1 }}>
                  {/* Checkbox */}
                  <input
                    type="checkbox"
                    checked={selected.has(app._id)}
                    onChange={() => toggleSelect(app._id)}
                    style={{ flexShrink: 0 }}
                  />

                  {/* Avatar */}
                  <div className="candidate-avatar" style={{ background: app.status === 'accepted' ? 'var(--accent)' : 'var(--brand)' }}>
                    {seeker.profilePhoto
                      ? <img src={seeker.profilePhoto} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                      : initials}
                  </div>

                  {/* Info */}
                  <div className="candidate-info" style={{ flex: 1 }}>
                    <div className="candidate-name">{seeker.firstName} {seeker.lastName}</div>
                    <div className="candidate-role">
                      {seeker.experience?.[0]?.jobRole || 'Job Seeker'} · {seeker.city || seeker.country || 'Location N/A'}
                    </div>
                    <div className="candidate-skills">
                      {(seeker.skills || []).slice(0, 4).map(s => (
                        <span key={s} className="skill-chip" style={{ fontSize: 11 }}>{s}</span>
                      ))}
                    </div>
                    {app.matchScore !== undefined && (
                      <div style={{ marginTop: 8 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Match score</span>
                          <span style={{ fontSize: 11, fontWeight: 700, color: getMatchColor(app.matchScore) }}>{app.matchScore}%</span>
                        </div>
                        <div className="match-bar">
                          <div className="match-bar-fill" style={{ width: `${app.matchScore}%`, background: getMatchColor(app.matchScore) }} />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Applied date */}
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', flexShrink: 0, minWidth: 70 }}>
                    <div>{new Date(app.appliedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</div>
                    <div style={{ marginTop: 4 }}><span className={`badge ${cfg.badge}`} style={{ fontSize: 11 }}>{cfg.label}</span></div>
                  </div>

                  {/* Actions */}
                  <div className="candidate-actions" style={{ flexShrink: 0, flexDirection: 'column', gap: 6 }}>
                    {app.status === 'pending' || app.status === 'viewed' ? (
                      <>
                        <button className="btn btn-accent btn-sm" onClick={() => updateStatus(app._id, 'accepted')}>✅ Accept</button>
                        <button className="btn btn-sm" style={{ background: 'var(--danger-light)', color: 'var(--danger)', border: 'none', cursor: 'pointer', borderRadius: 'var(--radius-md)', padding: '5px 12px', fontSize: 13 }} onClick={() => updateStatus(app._id, 'rejected')}>❌ Reject</button>
                      </>
                    ) : app.status === 'accepted' ? (
                      <button className="btn btn-outline btn-sm" onClick={async () => {
                        const res = await api.get(`/applications/${app._id}/contact`).catch(() => null);
                        if (res?.data) setContactModal(res.data);
                      }}>
                        📞 Contact
                      </button>
                    ) : (
                      <button className="btn btn-outline btn-sm" onClick={() => updateStatus(app._id, 'pending')}>↩ Undo</button>
                    )}
                    {seeker.resume && (
                      <a href={seeker.resume} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm" style={{ fontSize: 12, textAlign: 'center' }}>📄 Resume</a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </RecruiterLayout>
  );
}