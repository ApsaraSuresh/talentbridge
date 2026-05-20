// frontend/src/pages/recruiter/RecruiterPosts.jsx
// Recruiter creates posts (walk-ins, webinars, announcements)
// These appear in the Job Seeker dashboard feed
import { useState, useEffect } from 'react';
import { RecruiterLayout } from '../../components/layout/AppLayout';
import api from '../../utils/api';

const POST_TYPES = [
  { value: 'walkin',       label: '🚶 Walk-in Drive',  color: 'badge-amber', desc: 'On-site hiring event with direct interviews' },
  { value: 'webinar',      label: '💻 Webinar',         color: 'badge-blue',  desc: 'Online event or information session' },
  { value: 'announcement', label: '📢 Announcement',    color: 'badge-green', desc: 'General company news or update' },
  { value: 'general',      label: '📝 General Post',    color: 'badge-gray',  desc: 'Any other post for the feed' },
];

const EMPTY_FORM = { type: 'walkin', title: '', body: '', highlight: '', tags: '' };

export default function RecruiterPosts() {
  const [posts, setPosts]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editPost, setEditPost] = useState(null);
  const [form, setForm]         = useState(EMPTY_FORM);
  const [saving, setSaving]     = useState(false);
  const [error, setError]       = useState('');
  const [notif, setNotif]       = useState('');

  const showNotif = (msg) => { setNotif(msg); setTimeout(() => setNotif(''), 3500); };

  const fetchPosts = async () => {
    setLoading(true);
    try {
      // Recruiter sees their own posts — filter by their company
      const { data } = await api.get('/posts', { params: { limit: 50 } });
      // The API returns all posts; we show only those belonging to this recruiter's company
      // In a real app you'd add a ?mine=true filter; for now show all and note in UI
      setPosts(data.posts || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPosts(); }, []);

  const openCreate = () => {
    setEditPost(null);
    setForm(EMPTY_FORM);
    setError('');
    setShowModal(true);
  };

  const openEdit = (post) => {
    setEditPost(post);
    setForm({
      type:      post.type      || 'general',
      title:     post.title     || '',
      body:      post.body      || '',
      highlight: post.highlight || '',
      tags:      (post.tags || []).join(', '),
    });
    setError('');
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.title.trim() || !form.body.trim()) {
      setError('Title and body are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
      };
      if (editPost) {
        await api.put(`/posts/${editPost._id}`, payload);
        showNotif('✅ Post updated successfully');
      } else {
        await api.post('/posts', payload);
        showNotif('✅ Post published to seeker feed!');
      }
      setShowModal(false);
      fetchPosts();
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to save post.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (postId) => {
    if (!window.confirm('Delete this post? It will be removed from the seeker feed.')) return;
    try {
      await api.delete(`/posts/${postId}`);
      showNotif('🗑️ Post deleted');
      fetchPosts();
    } catch (e) {
      showNotif('❌ ' + (e.response?.data?.message || 'Delete failed'));
    }
  };

  const typeInfo = (type) => POST_TYPES.find(t => t.value === type) || POST_TYPES[3];

  return (
    <RecruiterLayout>
      {notif && <div className="notification show">{notif}</div>}

      <div className="main-content">
        {/* Header */}
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:28 }}>
          <div>
            <div className="dash-greeting">Feed Posts</div>
            <div className="dash-sub">Publish walk-ins, webinars and announcements to job seekers</div>
          </div>
          <button className="btn btn-accent" onClick={openCreate}>+ Create post</button>
        </div>

        {/* Post type guide */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:28 }}>
          {POST_TYPES.map(t => (
            <div key={t.value} className="card card-sm" style={{ cursor:'pointer', transition:'all 0.18s' }}
              onClick={() => { setForm(f => ({...f, type:t.value})); setShowModal(true); setEditPost(null); setError(''); }}>
              <div style={{ fontWeight:700, fontSize:14, marginBottom:4 }}>{t.label}</div>
              <div style={{ fontSize:12, color:'var(--text-muted)', lineHeight:1.5 }}>{t.desc}</div>
            </div>
          ))}
        </div>

        {/* Posts list */}
        {loading ? (
          <div style={{ display:'flex', justifyContent:'center', padding:64 }}><div className="ai-spinner" /></div>
        ) : posts.length === 0 ? (
          <div className="card" style={{ textAlign:'center', padding:64 }}>
            <div style={{ fontSize:40, marginBottom:16 }}>📢</div>
            <div style={{ fontWeight:700, fontSize:18, marginBottom:8 }}>No posts yet</div>
            <div style={{ color:'var(--text-muted)', marginBottom:24 }}>
              Create your first post to reach thousands of job seekers in their dashboard feed.
            </div>
            <button className="btn btn-accent" onClick={openCreate}>Create your first post</button>
          </div>
        ) : (
          <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
            {posts.map(post => {
              const ti = typeInfo(post.type);
              return (
                <div key={post._id} className="feed-post" style={{ position:'relative' }}>
                  <div className="post-header">
                    <div className="post-avatar">
                      {post.company?.logo
                        ? <img src={post.company.logo} alt="" style={{ width:'100%', height:'100%', objectFit:'cover', borderRadius:'50%' }} />
                        : (post.company?.name?.[0] || 'C')}
                    </div>
                    <div style={{ flex:1 }}>
                      <div className="post-company">{post.company?.name || 'Your Company'}</div>
                      <div className="post-time">{new Date(post.createdAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</div>
                    </div>
                    <div className="post-type">
                      <span className={`badge ${ti.color}`}>{ti.label}</span>
                    </div>
                    {/* Actions */}
                    <div style={{ display:'flex', gap:6, marginLeft:12 }}>
                      <button className="btn btn-outline btn-sm" onClick={() => openEdit(post)}>✏️ Edit</button>
                      <button className="btn btn-sm" onClick={() => handleDelete(post._id)}
                        style={{ background:'var(--danger-light)', color:'var(--danger)', border:'none', cursor:'pointer', borderRadius:'var(--radius-md)', padding:'6px 10px' }}>🗑</button>
                    </div>
                  </div>

                  <div className="post-body">
                    <div style={{ fontWeight:600, marginBottom:6, fontSize:15 }}>{post.title}</div>
                    <div>{post.body}</div>
                    {post.highlight && <div className="post-highlight">{post.highlight}</div>}
                  </div>

                  {(post.tags||[]).length > 0 && (
                    <div style={{ display:'flex', gap:6, marginTop:12, flexWrap:'wrap' }}>
                      {post.tags.map(tag => <span key={tag} className="badge badge-gray">{tag}</span>)}
                    </div>
                  )}

                  <div style={{ marginTop:12, fontSize:12, color:'var(--text-muted)', display:'flex', alignItems:'center', gap:16 }}>
                    <span>❤️ {post.likes || 0} likes</span>
                    <span style={{ background:'var(--accent-light)', color:'var(--accent-dark)', padding:'2px 10px', borderRadius:999, fontSize:11, fontWeight:500 }}>
                      ✅ Visible to all seekers
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ─── Create / Edit Modal ─── */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{editPost ? '✏️ Edit post' : '+ Create post'}</div>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>

            {error && (
              <div style={{ background:'var(--danger-light)', borderRadius:'var(--radius-md)', padding:'10px 14px', color:'var(--danger)', fontSize:13, marginBottom:16 }}>{error}</div>
            )}

            <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
              {/* Post type */}
              <div className="form-group">
                <label className="form-label">Post type *</label>
                <div style={{ display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:8 }}>
                  {POST_TYPES.map(t => (
                    <div key={t.value}
                      onClick={() => setForm(f => ({...f, type:t.value}))}
                      style={{ padding:'10px 14px', borderRadius:'var(--radius-md)', border:`2px solid ${form.type===t.value ? 'var(--accent)' : 'var(--border)'}`, background: form.type===t.value ? 'var(--accent-light)' : 'var(--card)', cursor:'pointer', transition:'all 0.18s' }}>
                      <div style={{ fontWeight:600, fontSize:13 }}>{t.label}</div>
                      <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:2 }}>{t.desc}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Title */}
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input className="form-input" value={form.title} onChange={e => setForm(f => ({...f, title:e.target.value}))}
                  placeholder={
                    form.type === 'walkin'  ? 'Walk-in Drive — React Developer · 15 Apr 2026' :
                    form.type === 'webinar' ? 'Webinar: How to crack frontend interviews' :
                    'Your post title here'
                  } />
              </div>

              {/* Body */}
              <div className="form-group">
                <label className="form-label">Content *</label>
                <textarea className="form-textarea" value={form.body} onChange={e => setForm(f => ({...f, body:e.target.value}))}
                  style={{ minHeight:120 }}
                  placeholder={
                    form.type === 'walkin'
                      ? 'Date: 15 Apr 2026\nTime: 10 AM – 4 PM\nVenue: TalentBridge Office, Chennai\nRoles: React Developer, Node.js Developer\nEligibility: B.Tech/B.E. with 0–3 years experience'
                      : form.type === 'webinar'
                      ? 'Join our free webinar on cracking frontend interviews.\nTopics: DSA, React deep dive, System design basics\nRegister at the link below.'
                      : 'Write your post content here...'
                  } />
              </div>

              {/* Highlight (optional callout) */}
              <div className="form-group">
                <label className="form-label">Highlight / callout <span style={{ color:'var(--text-muted)', fontWeight:400 }}>(optional)</span></label>
                <input className="form-input" value={form.highlight} onChange={e => setForm(f => ({...f, highlight:e.target.value}))}
                  placeholder="📅 Date: 15 Apr 2026  |  📍 Venue: TalentBridge Office, Chennai" />
                <div style={{ fontSize:12, color:'var(--text-muted)', marginTop:4 }}>Shown as a gold callout box below the content — great for key details like date, venue, link</div>
              </div>

              {/* Tags */}
              <div className="form-group">
                <label className="form-label">Tags <span style={{ color:'var(--text-muted)', fontWeight:400 }}>(comma-separated, optional)</span></label>
                <input className="form-input" value={form.tags} onChange={e => setForm(f => ({...f, tags:e.target.value}))}
                  placeholder="React, JavaScript, Fresher, Chennai" />
              </div>

              {/* Preview */}
              {(form.title || form.body) && (
                <div>
                  <div style={{ fontSize:12, fontWeight:600, color:'var(--text-muted)', marginBottom:8, textTransform:'uppercase', letterSpacing:'0.06em' }}>Preview</div>
                  <div className="feed-post" style={{ background:'var(--surface)' }}>
                    <div className="post-header">
                      <div className="post-avatar">C</div>
                      <div>
                        <div className="post-company">Your Company</div>
                        <div className="post-time">Just now</div>
                      </div>
                      <div className="post-type">
                        <span className={`badge ${typeInfo(form.type).color}`}>{typeInfo(form.type).label}</span>
                      </div>
                    </div>
                    <div className="post-body">
                      <div style={{ fontWeight:600, marginBottom:6 }}>{form.title || 'Title'}</div>
                      <div style={{ whiteSpace:'pre-wrap' }}>{form.body}</div>
                      {form.highlight && <div className="post-highlight">{form.highlight}</div>}
                    </div>
                    {form.tags && (
                      <div style={{ display:'flex', gap:6, marginTop:12, flexWrap:'wrap' }}>
                        {form.tags.split(',').map(t => t.trim()).filter(Boolean).map(tag => (
                          <span key={tag} className="badge badge-gray">{tag}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div style={{ display:'flex', gap:12, marginTop:24 }}>
              <button className="btn btn-accent" onClick={handleSave} disabled={saving}>
                {saving
                  ? <><div className="ai-spinner" style={{ width:16,height:16,borderWidth:2 }} /> Publishing...</>
                  : editPost ? '💾 Update post' : '🚀 Publish to feed'}
              </button>
              <button className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </RecruiterLayout>
  );
}