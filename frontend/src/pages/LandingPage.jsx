// frontend/src/pages/LandingPage.jsx
import { Link } from 'react-router-dom';

const STATS = [
  { num: '48,000+', label: 'Job seekers placed', accent: false },
  { num: '3,800+',  label: 'Companies hiring',   accent: false },
  { num: '1.2L+',   label: 'Jobs posted',        accent: false },
  { num: '94.2%',   label: 'Match accuracy',     accent: true  },
];

const COMPANIES = ['Google','Microsoft','Infosys','Wipro','TCS','Amazon','Flipkart','Zoho','Freshworks','PayPal'];

const FEATURES = [
  { icon: '🤖', title: 'AI-Powered Matching',     desc: 'Our intelligent algorithm analyses your skills, experience, and qualifications to recommend jobs with the highest compatibility score.' },
  { icon: '📄', title: 'Smart Resume Parsing',    desc: 'Upload your PDF resume and our AI extracts skills, education, and work history automatically — no manual entry needed.' },
  { icon: '⚡', title: 'Instant Applications',    desc: 'Apply to multiple jobs in seconds. Track every application status in real time — Pending, Viewed, Accepted, or Rejected.' },
  { icon: '🎯', title: 'Precision Recruiting',    desc: 'Recruiters get AI-ranked candidate lists with match scores so the most qualified candidates rise to the top automatically.' },
  { icon: '🔔', title: 'Real-time Notifications', desc: 'Stay informed with instant alerts for new matching jobs, application updates, walk-in drives, and webinars.' },
  { icon: '🏢', title: 'Company Feed',            desc: 'Follow companies and see their latest posts — walk-in drives, hiring events, webinars — all in a clean activity feed.' },
];

const HOW = [
  { step: '01', title: 'Create your profile',  desc: 'Sign up, complete onboarding, and upload your resume. Our AI parses it automatically.' },
  { step: '02', title: 'Get AI-matched jobs',  desc: 'See jobs ranked by match score based on your skills, experience, and qualifications.' },
  { step: '03', title: 'Apply and get hired',  desc: 'Apply in one click, track your application status, and land your dream role.' },
];

export default function LandingPage() {
  const openModal  = () => document.getElementById('modal-recruiter')?.classList.remove('hidden');
  const closeModal = () => document.getElementById('modal-recruiter')?.classList.add('hidden');

  return (
    <div>
      {/* HERO */}
      <div className="landing-hero">
        <div className="hero-bg-orb orb-1" />
        <div className="hero-bg-orb orb-2" />
        <nav className="hero-nav">
          <div className="nav-logo" style={{ color:'#fff' }}>TalentBridge<span className="logo-dot">.</span></div>
          <div className="hero-nav-links">
            {[['Features','#features'],['Companies','#companies'],['About Us','#about'],['Contact','#contact']].map(([l,h]) => (
              <a key={l} href={h} className="hero-nav-link">{l}</a>
            ))}
          </div>
          <div className="hero-nav-actions">
            <Link to="/login"  style={{ padding:'10px 20px', color:'rgba(255,255,255,0.85)', textDecoration:'none', fontSize:14, fontWeight:500 }}>Log in</Link>
            <Link to="/signup" style={{ padding:'10px 20px', background:'var(--accent)', color:'#fff', borderRadius:10, textDecoration:'none', fontSize:14, fontWeight:500 }}>Get started</Link>
          </div>
        </nav>

        <div className="hero-content">
          <div style={{ display:'inline-flex', alignItems:'center', gap:8, background:'rgba(0,200,150,0.15)', border:'1px solid rgba(0,200,150,0.3)', color:'var(--accent)', padding:'6px 16px', borderRadius:999, fontSize:13, fontWeight:600, marginBottom:24 }}>
            ✨ AI-Powered Job Matching Platform
          </div>
          <h1 className="hero-title">
            Your career,<br />matched by <span style={{ color:'var(--accent)' }}>AI</span>
          </h1>
          <p className="hero-subtitle">
            Upload your resume. Our AI finds jobs that truly match your skills, experience, and ambitions — not just keywords.
          </p>
          <div style={{ display:'flex', gap:16, flexWrap:'wrap', justifyContent:'center' }}>
            <Link to="/signup" style={{ display:'inline-flex', alignItems:'center', padding:'14px 28px', borderRadius:10, fontSize:16, fontWeight:600, background:'var(--accent)', color:'#fff', textDecoration:'none' }}>
              Find matching jobs →
            </Link>
            <button onClick={openModal} style={{ display:'inline-flex', alignItems:'center', padding:'14px 28px', borderRadius:10, fontSize:16, fontWeight:500, background:'rgba(255,255,255,0.12)', color:'#fff', border:'1.5px solid rgba(255,255,255,0.25)', cursor:'pointer', fontFamily:'var(--font-body)' }}>
              Be a Recruiter 🏢
            </button>
          </div>
        </div>

        <div className="stats-bar">
          {STATS.map((s,i) => (
            <div key={i} className="stat-item">
              <div className={`stat-num${s.accent ? ' stat-accent' : ''}`}>{s.num}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* COMPANIES */}
      <section id="companies" className="companies-section">
        <div style={{ maxWidth:1100, margin:'0 auto' }}>
          <h2 className="section-title">Trusted by top companies</h2>
          <p className="section-sub">Join 3,800+ companies already hiring on TalentBridge</p>
          <div className="company-logos">
            {COMPANIES.map(c => <div key={c} className="company-logo-item">{c}</div>)}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="features-section">
        <div style={{ maxWidth:1100, margin:'0 auto' }}>
          <h2 className="section-title">Everything you need to land your dream job</h2>
          <p className="section-sub">Powerful tools for job seekers and recruiters alike</p>
          <div className="features-grid">
            {FEATURES.map(f => (
              <div key={f.title} className="feature-card">
                <span className="feature-icon">{f.icon}</span>
                <div className="feature-title">{f.title}</div>
                <div className="feature-desc">{f.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="about" style={{ padding:'64px 48px', background:'var(--surface)' }}>
        <div style={{ maxWidth:900, margin:'0 auto', textAlign:'center' }}>
          <h2 className="section-title" style={{ textAlign:'center' }}>How TalentBridge works</h2>
          <p className="section-sub" style={{ textAlign:'center' }}>Three simple steps to your next opportunity</p>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:32, marginTop:40 }}>
            {HOW.map(s => (
              <div key={s.step}>
                <div style={{ width:56, height:56, background:'var(--accent-light)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 16px', fontFamily:'var(--font-display)', fontWeight:800, fontSize:18, color:'var(--accent-dark)' }}>{s.step}</div>
                <div style={{ fontFamily:'var(--font-display)', fontSize:18, fontWeight:700, marginBottom:8, color:'var(--text-primary)' }}>{s.title}</div>
                <div style={{ color:'var(--text-secondary)', fontSize:14, lineHeight:1.7 }}>{s.desc}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop:48 }}>
            <Link to="/signup" style={{ display:'inline-flex', alignItems:'center', padding:'14px 28px', borderRadius:10, fontSize:16, fontWeight:600, background:'var(--accent)', color:'#fff', textDecoration:'none' }}>
              Get started — it's free
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer id="contact" className="footer">
        <div style={{ maxWidth:1100, margin:'0 auto' }}>
          <div className="footer-grid">
            <div>
              <div className="footer-brand">TalentBridge<span style={{ color:'var(--accent)' }}>.</span></div>
              <div className="footer-desc">AI-powered job matching that connects the right talent with the right opportunities across India.</div>
              <div style={{ marginTop:20, display:'flex', flexDirection:'column', gap:6, fontSize:13 }}>
                <span>📧 hello@talentbridge.in</span>
                <span>📞 +91 98765 43210</span>
                <span>📍 Chennai, Tamil Nadu, India</span>
              </div>
            </div>
            {[
              ['Platform', [['Find jobs','/signup'],['Post jobs','/recruiter-registration'],['Features','#features'],['Pricing','#']]],
              ['Company',  [['About us','#about'],['Blog','#'],['Careers','#'],['Contact','#contact']]],
              ['Legal',    [['Privacy Policy','#'],['Terms of Service','#'],['Cookie Policy','#']]],
            ].map(([heading, links]) => (
              <div key={heading}>
                <div className="footer-heading">{heading}</div>
                {links.map(([label, to]) => (
                  <Link key={label} to={to} className="footer-link">{label}</Link>
                ))}
              </div>
            ))}
          </div>
          <div className="footer-bottom">
            <div>© {new Date().getFullYear()} TalentBridge. All rights reserved.</div>
            <div style={{ display:'flex', gap:10 }}>
              {[['LI','LinkedIn'],['TW','Twitter'],['IG','Instagram'],['GH','GitHub']].map(([abbr,name]) => (
                <a key={abbr} href="#" aria-label={name} style={{ width:32, height:32, borderRadius:6, background:'rgba(255,255,255,0.1)', display:'flex', alignItems:'center', justifyContent:'center', color:'rgba(255,255,255,0.65)', fontSize:11, textDecoration:'none', fontWeight:700 }}>{abbr}</a>
              ))}
            </div>
          </div>
        </div>
      </footer>

      {/* RECRUITER MODAL */}
      <div id="modal-recruiter" className="modal-overlay hidden" onClick={e => { if (e.target === e.currentTarget) closeModal(); }}>
        <div className="modal" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <div className="modal-title">Start hiring on TalentBridge 🏢</div>
            <button className="modal-close" onClick={closeModal}>✕</button>
          </div>
          <p style={{ color:'var(--text-secondary)', fontSize:14, marginBottom:24, lineHeight:1.7 }}>
            Join 3,800+ companies using TalentBridge to find top talent. Our AI matches your job requirements with the most qualified candidates automatically.
          </p>
          <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
            <Link to="/recruiter-registration" className="btn btn-accent btn-lg w-full" onClick={closeModal}>Register your company →</Link>
            <button className="btn btn-outline w-full" onClick={closeModal}>Maybe later</button>
          </div>
        </div>
      </div>
    </div>
  );
}