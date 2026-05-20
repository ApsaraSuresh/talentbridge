// frontend/src/pages/recruiter/SubscriptionPage.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { RecruiterLayout } from '../../components/layout/AppLayout';
import api from '../../utils/api';

const PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    price: 899,
    period: '/month',
    features: [
      'Up to 5 job postings/month',
      'View candidate names & skills',
      'Basic match score',
      'Email notifications',
      'Standard support',
    ],
    cta: 'Get Starter',
    featured: false,
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 1999,
    period: '/month',
    features: [
      'Unlimited job postings',
      'Full candidate profile access',
      'Contact details on acceptance',
      'Advanced AI match scoring',
      'Excel export of candidates',
      'Feed posts (walk-ins, webinars)',
      'Priority support',
    ],
    cta: 'Get Pro',
    featured: true,
  },
];

export default function SubscriptionPage() {
  const navigate = useNavigate();
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState('');
  const [notif, setNotif] = useState('');

  useEffect(() => {
    api.get('/companies/my')
      .then(({ data }) => setCompany(data.company))
      .finally(() => setLoading(false));
  }, []);

  const showNotif = (msg) => { setNotif(msg); setTimeout(() => setNotif(''), 4000); };

  const handleSubscribe = async (planId) => {
    setPaying(planId);
    try {
      // 1. Create Razorpay order
      const { data } = await api.post('/payments/create-order', { plan: planId });

      // 2. Open Razorpay checkout
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: data.amount,
        currency: data.currency || 'INR',
        name: 'TalentBridge',
        description: `${planId === 'pro' ? 'Pro' : 'Starter'} Plan — Monthly Subscription`,
        order_id: data.orderId,
        handler: async (response) => {
          // 3. Verify payment on backend
          await api.post('/payments/verify', {
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            plan: planId,
          });
          showNotif('✅ Payment successful! Your plan is now active.');
          setCompany(c => ({ ...c, plan: planId }));
          setTimeout(() => navigate('/recruiter/dashboard'), 2000);
        },
        prefill: { name: company?.name || '' },
        theme: { color: '#0A2540' },
      };

      // Load Razorpay script dynamically
      if (!window.Razorpay) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://checkout.razorpay.com/v1/checkout.js';
          script.onload = resolve;
          script.onerror = reject;
          document.body.appendChild(script);
        });
      }

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      showNotif('❌ Payment failed. Please try again.');
    } finally {
      setPaying('');
    }
  };

  return (
    <RecruiterLayout>
      {notif && <div className="notification show">{notif}</div>}

      <div className="main-content">
        <div className="dash-header" style={{ textAlign: 'center' }}>
          <div className="dash-greeting">Choose your plan 💎</div>
          <div className="dash-sub">Unlock powerful recruiting tools — cancel anytime</div>
        </div>

        {/* Current plan banner */}
        {company?.plan && (
          <div style={{ background: 'var(--accent-light)', border: '1px solid rgba(0,200,150,0.3)', borderRadius: 'var(--radius-md)', padding: '12px 20px', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 20 }}>✅</span>
            <div>
              <div style={{ fontWeight: 700 }}>You're on the {company.plan === 'pro' ? 'Pro' : 'Starter'} plan</div>
              {company.planExpiresAt && <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Renews {new Date(company.planExpiresAt).toLocaleDateString('en-IN')}</div>}
            </div>
          </div>
        )}

        <div className="plans-grid">
          {PLANS.map(plan => (
            <div key={plan.id} className={`plan-card ${plan.featured ? 'featured' : ''}`}>
              {plan.featured && <div className="plan-badge">Most popular</div>}
              <div className="plan-name">{plan.name}</div>
              <div className="plan-price">₹{plan.price.toLocaleString('en-IN')}</div>
              <div className="plan-period">{plan.period} · billed monthly</div>
              <ul className="plan-features">
                {plan.features.map(f => <li key={f} className="plan-feature">{f}</li>)}
              </ul>
              {company?.plan === plan.id ? (
                <button className="btn btn-outline w-full" disabled style={{ opacity: 0.7 }}>Current plan</button>
              ) : (
                <button
                  className={`btn ${plan.featured ? 'btn-accent' : 'btn-primary'} w-full`}
                  onClick={() => handleSubscribe(plan.id)}
                  disabled={!!paying}
                >
                  {paying === plan.id
                    ? <><div className="ai-spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Processing...</>
                    : plan.cta}
                </button>
              )}
            </div>
          ))}
        </div>

        {/* FAQ */}
        <div className="card" style={{ marginTop: 32 }}>
          <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 20 }}>Frequently asked questions</div>
          {[
            ['Can I cancel anytime?', 'Yes — you can cancel your subscription at any time. Your plan remains active until the end of the billing period.'],
            ['What payment methods are accepted?', 'We accept all major credit/debit cards, UPI, net banking, and wallets through Razorpay.'],
            ['What happens to my jobs if I downgrade?', 'Existing jobs remain active. If you exceed the Starter limit, new postings will be paused.'],
            ['How does the AI matching work?', 'Our AI analyses candidates\' skills, experience, and qualifications against your job requirements to compute a match score.'],
          ].map(([q, a], i) => (
            <div key={i} style={{ padding: '16px 0', borderTop: i > 0 ? '1px solid var(--border)' : 'none' }}>
              <div style={{ fontWeight: 600, marginBottom: 6 }}>{q}</div>
              <div style={{ fontSize: 14, color: 'var(--text-secondary)' }}>{a}</div>
            </div>
          ))}
        </div>
      </div>
    </RecruiterLayout>
  );
}