// frontend/src/pages/seeker/SeekerDashboard.jsx
// Feed + metrics, all data from backend
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { SeekerLayout } from '../../components/layout/AppLayout';
import api from '../../utils/api';

export default function SeekerDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [posts, setPosts] = useState([]);
  const [metrics, setMetrics] = useState({ applied: 0, saved: 0, matchedJobs: 0 });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    Promise.all([
      api.get('/posts', { params: { type: filter !== 'all' ? filter : undefined } }),
      api.get('/applications/my').catch(() => ({ data: { applications: [] } })),
      api.get('/users/saved-jobs').catch(() => ({ data: { savedJobs: [] } })),
    ]).then(([postsRes, appsRes, savedRes]) => {
      setPosts(postsRes.data.posts || []);
      setMetrics({
        applied: appsRes.data.applications?.length || 0,
        saved: savedRes.data.savedJobs?.length || 0,
        matchedJobs: 0,
      });
    }).finally(() => setLoading(false));
  }, [filter]);

  const firstName = user?.firstName || user?.email?.split('@')[0] || 'there';

  const POST_TYPE_COLORS = {
    walkin:       { badge: 'badge-amber', label: 'Walk-in Drive' },
    webinar:      { badge: 'badge-blue',  label: 'Webinar' },
    announcement: { badge: 'badge-green', label: 'Announcement' },
    general:      { badge: 'badge-gray',  label: 'Post' },
  };

  return (
    <SeekerLayout>
      <div className="main-content">
        {/* ─── Header ─── */}
        <div className="dash-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div className="dash-greeting">Good morning, {firstName}! 👋</div>
            <div className="dash-sub">Here's what's happening in your job search today</div>
          </div>
          <button className="btn btn-accent" onClick={() => navigate('/jobs?match=1')}>
            🤖 Find matching jobs
          </button>
        </div>

        {/* ─── Metrics ─── */}
        <div className="metrics-grid" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
          {[
            { icon: '📨', num: metrics.applied, label: 'Applications sent', sub: 'Track status in Profile' },
            { icon: '🔖', num: metrics.saved,   label: 'Saved jobs',        sub: 'Review later' },
            { icon: '🤖', num: metrics.matchedJobs, label: 'AI matches',    sub: 'Based on your profile' },
          ].map((m, i) => (
            <div key={i} className="metric-card">
              <div className="metric-icon">{m.icon}</div>
              <div className="metric-num">{m.num}</div>
              <div className="metric-label">{m.label}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{m.sub}</div>
            </div>
          ))}
        </div>

        {/* ─── Feed filters ─── */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700 }}>Recent posts</div>
          <div style={{ display: 'flex', gap: 8 }}>
            {['all','walkin','webinar','announcement'].map(f => (
              <button key={f} className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setFilter(f)}>
                {f === 'all' ? 'All' : f === 'walkin' ? 'Walk-ins' : f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* ─── Feed ─── */}
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><div className="ai-spinner" /></div>
        ) : posts.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>📭</div>
            <div>No posts yet. Check back soon!</div>
          </div>
        ) : (
          posts.map(post => {
            const typeInfo = POST_TYPE_COLORS[post.type] || POST_TYPE_COLORS.general;
            return (
              <div key={post._id} className="feed-post">
                <div className="post-header">
                  <div className="post-avatar">
                    {post.company?.logo
                      ? <img src={post.company.logo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                      : (post.company?.name?.[0] || 'C')}
                  </div>
                  <div>
                    <div className="post-company">{post.company?.name || 'Company'}</div>
                    <div className="post-time">{new Date(post.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                  </div>
                  <div className="post-type">
                    <span className={`badge ${typeInfo.badge}`}>{typeInfo.label}</span>
                  </div>
                </div>
                <div className="post-body">
                  <div style={{ fontWeight: 600, marginBottom: 6 }}>{post.title}</div>
                  <div>{post.body}</div>
                  {post.highlight && <div className="post-highlight">{post.highlight}</div>}
                </div>
                {post.tags?.length > 0 && (
                  <div style={{ display: 'flex', gap: 6, marginTop: 12, flexWrap: 'wrap' }}>
                    {post.tags.map(tag => (
                      <span key={tag} className="badge badge-gray">{tag}</span>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </SeekerLayout>
  );
}