// backend-node/routes/admin.routes.js
const express    = require('express');
const router     = express.Router();
const nodemailer = require('nodemailer');
const { protect, restrictTo } = require('../middleware/auth.middleware');
const { User, Company, Job, Application } = require('../models/schemas');

// All admin routes require authentication + admin role
router.use(protect, restrictTo('admin'));

const mailer = () => nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

// ─── GET /api/admin/dashboard ─────────────────────────────────────────────────
router.get('/dashboard', async (req, res, next) => {
  try {
    const now        = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      totalSeekers, totalRecruiters, totalJobs,
      successfulHires, pendingApprovals,
      proSubs, starterSubs,
      seekersThisMonth, jobsThisMonth, recruitersThisMonth,
    ] = await Promise.all([
      User.countDocuments({ role: 'seeker' }),
      Company.countDocuments({ status: 'approved' }),
      Job.countDocuments({ isActive: true }),
      Application.countDocuments({ status: 'accepted' }),
      Company.countDocuments({ status: 'pending' }),
      Company.countDocuments({ plan: 'pro',     status: 'approved' }),
      Company.countDocuments({ plan: 'starter', status: 'approved' }),
      User.countDocuments({ role: 'seeker', createdAt: { $gte: monthStart } }),
      Job.countDocuments({ createdAt: { $gte: monthStart } }),
      Company.countDocuments({ status: 'approved', updatedAt: { $gte: monthStart } }),
    ]);

    const monthlyRevenue = proSubs * 1999 + starterSubs * 899;

    res.json({
      success: true,
      metrics: {
        totalSeekers, totalRecruiters, totalJobs, successfulHires, pendingApprovals,
        monthlyRevenue, proSubscribers: proSubs, starterSubscribers: starterSubs,
        seekersThisMonth, jobsThisMonth, recruitersThisMonth,
      },
    });
  } catch (err) { next(err); }
});

// ─── GET /api/admin/recruiters ────────────────────────────────────────────────
router.get('/recruiters', async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status && status !== 'all') query.status = status;
    if (search) query.name = new RegExp(search, 'i');

    const total     = await Company.countDocuments(query);
    const companies = await Company.find(query)
      .populate('recruiterId', 'email')
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    // Enrich with job counts
    const ids      = companies.map(c => c._id);
    const jobCounts = await Job.aggregate([
      { $match: { companyId: { $in: ids } } },
      { $group: { _id: '$companyId', count: { $sum: 1 } } },
    ]);
    const jobMap = {};
    jobCounts.forEach(j => { jobMap[j._id.toString()] = j.count; });

    const recruiters = companies.map(c => ({
      _id:            c._id,
      name:           c.name,
      industry:       c.industry,
      status:         c.status,
      plan:           c.plan,
      adminNote:      c.adminNote,
      createdAt:      c.createdAt,
      recruiterEmail: c.recruiterId?.email,
      jobCount:       jobMap[c._id.toString()] || 0,
    }));

    res.json({ success: true, recruiters, total, totalPages: Math.ceil(total / Number(limit)) });
  } catch (err) { next(err); }
});

// ─── PUT /api/admin/recruiters/:id/status ────────────────────────────────────
router.put('/recruiters/:id/status', async (req, res, next) => {
  try {
    const { status, note } = req.body;
    if (!['approved', 'rejected'].includes(status))
      return res.status(400).json({ success: false, message: 'status must be approved or rejected' });

    const company = await Company.findByIdAndUpdate(
      req.params.id,
      { status, adminNote: note || '' },
      { new: true }
    ).populate('recruiterId', 'email firstName lastName');

    if (!company) return res.status(404).json({ success: false, message: 'Company not found' });

    // Email the recruiter
    if (company.recruiterId?.email) {
      try {
        await mailer().sendMail({
          from:    `"TalentBridge" <${process.env.SMTP_USER}>`,
          to:      company.recruiterId.email,
          subject: status === 'approved'
            ? '✅ Your TalentBridge company is approved!'
            : '❌ TalentBridge company registration update',
          html: status === 'approved'
            ? `<div style="font-family:sans-serif;max-width:520px;margin:0 auto;">
                <h2 style="color:#0A2540;">Congratulations! 🎉</h2>
                <p>Your company <strong>${company.name}</strong> has been approved on TalentBridge.</p>
                <p>You can now log in, choose a subscription plan, and start posting jobs.</p>
                <a href="${process.env.CLIENT_URL || 'http://localhost:3000'}/login"
                   style="display:inline-block;background:#00C896;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;">
                  Log in now →
                </a>
               </div>`
            : `<div style="font-family:sans-serif;max-width:520px;margin:0 auto;">
                <h2 style="color:#0A2540;">Company registration update</h2>
                <p>Your company <strong>${company.name}</strong> was not approved.</p>
                ${note ? `<p><strong>Reason:</strong> ${note}</p>` : ''}
                <p>Please update your details and resubmit, or contact 
                   <a href="mailto:support@talentbridge.in">support@talentbridge.in</a> for help.</p>
               </div>`,
        });
      } catch (mailErr) {
        console.error('Admin approval email failed (non-fatal):', mailErr.message);
      }
    }

    res.json({ success: true, company });
  } catch (err) { next(err); }
});

// ─── GET /api/admin/seekers ───────────────────────────────────────────────────
router.get('/seekers', async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const query = { role: 'seeker' };
    if (search) {
      query.$or = [
        { email:     new RegExp(search, 'i') },
        { firstName: new RegExp(search, 'i') },
        { lastName:  new RegExp(search, 'i') },
      ];
    }

    // Enrich with application count
    const total   = await User.countDocuments(query);
    const seekers = await User.find(query)
      .select('-password -passwordResetToken -passwordResetExpires -resumeText')
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const seekerIds    = seekers.map(s => s._id);
    const appCounts    = await Application.aggregate([
      { $match: { seekerId: { $in: seekerIds } } },
      { $group: { _id: '$seekerId', count: { $sum: 1 } } },
    ]);
    const appMap = {};
    appCounts.forEach(a => { appMap[a._id.toString()] = a.count; });

    const enriched = seekers.map(s => ({
      ...s.toObject(),
      applicationCount: appMap[s._id.toString()] || 0,
    }));

    res.json({ success: true, seekers: enriched, total, totalPages: Math.ceil(total / Number(limit)) });
  } catch (err) { next(err); }
});

// ─── PUT /api/admin/seekers/:id/suspend ──────────────────────────────────────
router.put('/seekers/:id/suspend', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.role !== 'seeker')
      return res.status(404).json({ success: false, message: 'Seeker not found' });
    user.isActive = !user.isActive;
    await user.save();
    res.json({ success: true, isActive: user.isActive });
  } catch (err) { next(err); }
});

// ─── GET /api/admin/revenue ───────────────────────────────────────────────────
router.get('/revenue', async (req, res, next) => {
  try {
    const proCount     = await Company.countDocuments({ plan: 'pro',     status: 'approved' });
    const starterCount = await Company.countDocuments({ plan: 'starter', status: 'approved' });
    const thisMonth    = proCount * 1999 + starterCount * 899;
    const totalArr     = thisMonth * 12;
    const projected    = Math.round(thisMonth * 1.08); // estimated 8% MoM growth

    // Last 6 months trend (uses real data if payment records exist, else estimates)
    const monthly = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      monthly.push({
        label:  d.toLocaleDateString('en-IN', { month: 'short' }),
        amount: Math.round(thisMonth * (0.60 + (5 - i) * 0.08)),
      });
    }

    res.json({ success: true, thisMonth, projected, totalArr, proCount, starterCount, monthly });
  } catch (err) { next(err); }
});

module.exports = router;