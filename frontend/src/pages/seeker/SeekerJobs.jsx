// frontend/src/pages/seeker/SeekerJobs.jsx
// All jobs from DB with AI match scores — preserves original design
import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { SeekerLayout } from '../../components/layout/AppLayout';
import api from '../../utils/api';

export default function SeekerJobs() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [jobs, setJobs] = useState([]);
  const [matchScores, setMatchScores] = useState({});
  const [loading, setLoading] = useState(true);
  const [matchLoading, setMatchLoading] = useState(false);
  const [savedJobs, setSavedJobs] = useState(new Set());
  const [filters, setFilters] = useState({ search: '', experience: '', company: '', role: '', datePosted: '' });
  const [matchMode, setMatchMode] = useState(searchParams.get('match') === '1');
  const [selectedJob, setSelectedJob] = useState(null);
  const [matchModal, setMatchModal] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/jobs', { params: { ...filters, page, limit: 10 } });
      setJobs(data.jobs);
      setTotalPages(data.totalPages);
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => { fetchJobs(); }, [fetchJobs]);

  useEffect(() => {
    api.get('/users/saved-jobs').then(({ data }) => {
      setSavedJobs(new Set(data.savedJobs?.map(j => j._id) || []));
    }).catch(() => {});
  }, []);

  const runAIMatch = async () => {
    setMatchLoading(true);
    try {
      const { data } = await api.get('/jobs/match/me');
      const scores = {};
      data.results?.forEach(r => { scores[r._id] = r; });
      setMatchScores(scores);
      setMatchMode(true);
    } finally {
      setMatchLoading(false);
    }
  };

  const toggleSave = async (jobId) => {
    await api.post(`/users/saved-jobs/${jobId}`);
    setSavedJobs(prev => {
      const next = new Set(prev);
      if (next.has(jobId)) next.delete(jobId); else next.add(jobId);
      return next;
    });
  };

  const applyJob = async (job) => {
    if (job.applyLink) {
      window.open(job.applyLink, '_blank');
      await api.post('/applications', { jobId: job._id });
    }
  };

  const sortedJobs = matchMode && Object.keys(matchScores).length > 0
    ? [...jobs].sort((a, b) => (matchScores[b._id]?.score || 0) - (matchScores[a._id]?.score || 0))
    : jobs;

  const getMatchClass = (score) => score >= 75 ? 'high' : score >= 50 ? 'mid' : 'low';

  return (
    <SeekerLayout>
      <div className="main-content">
        <div className="dash-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div className="dash-greeting">Browse Jobs</div>
              <div className="dash-sub">{jobs.length} opportunities available</div>
            </div>
            <button
              className={`btn ${matchMode ? 'btn-primary' : 'btn-accent'}`}
              onClick={runAIMatch}
              disabled={matchLoading}
            >
              {matchLoading ? <><div className="ai-spinner" style={{ width:16,height:16,borderWidth:2 }} /> Analysing...</> : '🤖 Match with my profile'}
            </button>
          </div>
        </div>

        {/* ─── Search + Filters ─── */}
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="search-bar" style={{ marginBottom: 16 }}>
            <span className="search-icon">🔍</span>
            <input
              placeholder="Search job title, company, skills..."
              value={filters.search}
              onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}
            />
          </div>
          <div className="form-row">
            <select className="form-select" value={filters.experience} onChange={e => setFilters(f => ({ ...f, experience: e.target.value }))}>
              <option value="">Any experience</option>
              <option value="0">Fresher (0 yrs)</option>
              <option value="1">1+ years</option>
              <option value="3">3+ years</option>
              <option value="5">5+ years</option>
            </select>
            <select className="form-select" value={filters.datePosted} onChange={e => setFilters(f => ({ ...f, datePosted: e.target.value }))}>
              <option value="">Any time</option>
              <option value="1">Last 24 hours</option>
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
            </select>
            <input className="form-input" placeholder="Filter by company" value={filters.company}
              onChange={e => setFilters(f => ({ ...f, company: e.target.value }))} />
            <input className="form-input" placeholder="Filter by role" value={filters.role}
              onChange={e => setFilters(f => ({ ...f, role: e.target.value }))} />
          </div>
        </div>

        {matchMode && Object.keys(matchScores).length > 0 && (
          <div style={{ background: 'var(--accent-light)', border: '1px solid rgba(0,200,150,0.3)', borderRadius: 'var(--radius-md)', padding: '12px 16px', marginBottom: 16, fontSize: 13, color: 'var(--accent-dark)' }}>
            🤖 Jobs sorted by AI match score based on your profile, skills and experience
          </div>
        )}

        {/* ─── Jobs List ─── */}
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 64 }}><div className="ai-spinner" /></div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {sortedJobs.map(job => {
              const match = matchScores[job._id];
              const isSaved = savedJobs.has(job._id);
              return (
                <div key={job._id} className="job-card" onClick={() => setSelectedJob(job)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
                        <div style={{ width: 42, height: 42, borderRadius: 8, background: 'var(--surface)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 16, color: 'var(--brand)' }}>
                          {job.company?.name?.[0] || 'C'}
                        </div>
                        <div>
                          <div style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 700 }}>{job.title}</div>
                          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{job.company?.name} · {job.location}</div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                        <span className="badge badge-gray">{job.type}</span>
                        <span className="badge badge-gray">
                          {job.experienceMin === 0 && !job.experienceMax ? 'Fresher' : `${job.experienceMin}–${job.experienceMax || '+'} yrs`}
                        </span>
                        {job.salaryMin && <span className="badge badge-green">₹{job.salaryMin}–{job.salaryMax}/mo</span>}
                        <span className="badge badge-gray">Posted {new Date(job.createdAt).toLocaleDateString('en-IN', { day:'numeric', month:'short' })}</span>
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {job.requiredSkills?.slice(0, 5).map(skill => (
                          <span key={skill} className="skill-chip" style={{ fontSize: 12 }}>{skill}</span>
                        ))}
                        {job.requiredSkills?.length > 5 && <span className="badge badge-gray">+{job.requiredSkills.length - 5} more</span>}
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8, marginLeft: 16 }}>
                      {match && (
                        <div
                          className={`match-ring ${getMatchClass(match.score)}`}
                          title="AI Match Score"
                          onClick={e => { e.stopPropagation(); setMatchModal({ job, match }); }}
                          style={{ cursor: 'pointer' }}
                        >
                          {match.score}%
                        </div>
                      )}
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          className={`btn btn-icon btn-ghost`}
                          title={isSaved ? 'Unsave' : 'Save'}
                          onClick={e => { e.stopPropagation(); toggleSave(job._id); }}
                        >
                          {isSaved ? '🔖' : '🏷️'}
                        </button>
                        <button
                          className="btn btn-accent btn-sm"
                          onClick={e => { e.stopPropagation(); applyJob(job); }}
                        >
                          Apply
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {sortedJobs.length === 0 && (
              <div className="card" style={{ textAlign: 'center', padding: 48 }}>
                <div style={{ fontSize: 32, marginBottom: 12 }}>🔍</div>
                <div style={{ color: 'var(--text-muted)' }}>No jobs found. Try adjusting your filters.</div>
              </div>
            )}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 32 }}>
            <button className="btn btn-outline btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>← Prev</button>
            <span style={{ padding: '6px 14px', fontSize: 13, color: 'var(--text-muted)' }}>Page {page} of {totalPages}</span>
            <button className="btn btn-outline btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next →</button>
          </div>
        )}
      </div>

      {/* ─── AI Match Detail Modal ─── */}
      {matchModal && (
        <div className="modal-overlay" onClick={() => setMatchModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">🤖 AI Match Analysis</div>
              <button className="modal-close" onClick={() => setMatchModal(null)}>✕</button>
            </div>
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <div className={`match-ring ${getMatchClass(matchModal.match.score)}`} style={{ width: 80, height: 80, fontSize: 22, margin: '0 auto' }}>
                {matchModal.match.score}%
              </div>
              <div style={{ marginTop: 12, fontWeight: 700 }}>{matchModal.job.title}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>{matchModal.job.company?.name}</div>
            </div>
            {[
              { label: '⚡ Skills', key: 'skills', color: 'var(--accent)' },
              { label: '💼 Experience', key: 'experience', color: '#4299E1' },
              { label: '🎓 Qualification', key: 'qualification', color: 'var(--gold)' },
            ].map(({ label, key, color }) => (
              <div key={key} className="match-detail-row">
                <div className="match-detail-label">{label}</div>
                <div className="match-detail-bar" style={{ flex: 1, height: 6, background: 'var(--border)', borderRadius: 99, margin: '0 16px' }}>
                  <div style={{ width: `${matchModal.match.breakdown[key]}%`, height: '100%', background: color, borderRadius: 99, transition: 'width 0.6s ease' }} />
                </div>
                <div className="match-detail-value">{matchModal.match.breakdown[key]}%</div>
              </div>
            ))}
            <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
              <button className="btn btn-accent w-full" onClick={() => applyJob(matchModal.job)}>Apply Now</button>
              <button className="btn btn-outline" onClick={() => setMatchModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </SeekerLayout>
  );
}