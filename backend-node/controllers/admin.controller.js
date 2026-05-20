// ════════════════════════════════════════════════
// backend-node/controllers/admin.controller.js
// ════════════════════════════════════════════════

const { User, Company, Job, Application } = require('../models/schemas');
const nodemailer = require('nodemailer');
 
exports.getDashboard = async (req, res, next) => {
  try {
    const [totalSeekers, totalRecruiters, totalJobs, totalApplications] = await Promise.all([
      User.countDocuments({ role: 'seeker' }),
      Company.countDocuments({ status: 'approved' }),
      Job.countDocuments({ isActive: true }),
      Application.countDocuments({ status: 'accepted' }),
    ]);
 
    const proSubs = await Company.countDocuments({ plan: 'pro', status: 'approved' });
    const starterSubs = await Company.countDocuments({ plan: 'starter', status: 'approved' });
    const monthlyRevenue = (proSubs * 1999 + starterSubs * 899) * 100; // paise
 
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const seekersThisMonth = await User.countDocuments({ role: 'seeker', createdAt: { $gte: monthStart } });
    const recruitersThisMonth = await Company.countDocuments({ status: 'approved', updatedAt: { $gte: monthStart } });
    const jobsThisMonth = await Job.countDocuments({ createdAt: { $gte: monthStart } });
    const pendingApprovals = await Company.countDocuments({ status: 'pending' });
 
    res.json({
      success: true,
      metrics: {
        totalSeekers, totalRecruiters, totalJobs,
        successfulHires: totalApplications,
        monthlyRevenue, proSubscribers: proSubs, starterSubscribers: starterSubs,
        seekersThisMonth, recruitersThisMonth, jobsThisMonth, pendingApprovals,
      }
    });
  } catch (err) { next(err); }
};
 
exports.getRecruiters = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const query = {};
    if (status && status !== 'all') query.status = status;
    if (search) query.name = new RegExp(search, 'i');
 
    const companies = await Company.find(query)
      .populate('recruiterId', 'email')
      .sort({ createdAt: -1 });
 
    const recruiters = companies.map(c => ({
      _id: c._id,
      name: c.name,
      industry: c.industry,
      status: c.status,
      plan: c.plan,
      adminNote: c.adminNote,
      createdAt: c.createdAt,
      recruiterEmail: c.recruiterId?.email,
    }));
 
    res.json({ success: true, recruiters });
  } catch (err) { next(err); }
};
 
exports.updateRecruiterStatus = async (req, res, next) => {
  try {
    const { status, note } = req.body;
    const company = await Company.findByIdAndUpdate(
      req.params.id,
      { status, adminNote: note },
      { new: true }
    ).populate('recruiterId', 'email');
 
    // Send email to recruiter
    if (company?.recruiterId?.email) {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST, port: 587,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      });
      await transporter.sendMail({
        from: `"TalentBridge" <${process.env.SMTP_USER}>`,
        to: company.recruiterId.email,
        subject: status === 'approved' ? '✅ Your company is approved on TalentBridge!' : '❌ TalentBridge company registration update',
        html: status === 'approved'
          ? `<h2>Congratulations!</h2><p>Your company <strong>${company.name}</strong> has been approved. You can now log in and start posting jobs.</p>`
          : `<h2>Registration Update</h2><p>Your company <strong>${company.name}</strong> registration was not approved. Reason: ${note || 'Please contact support.'}</p>`,
      });
    }
 
    res.json({ success: true, company });
  } catch (err) { next(err); }
};
 
exports.getSeekers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const query = { role: 'seeker' };
    if (search) query.$or = [
      { email: new RegExp(search, 'i') },
      { firstName: new RegExp(search, 'i') },
      { lastName: new RegExp(search, 'i') },
    ];
    const total = await User.countDocuments(query);
    const seekers = await User.find(query)
      .select('-password -resumeText')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit).limit(Number(limit));
    res.json({ success: true, seekers, totalPages: Math.ceil(total / limit) });
  } catch (err) { next(err); }
};
 
exports.suspendSeeker = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    user.isActive = !user.isActive;
    await user.save();
    res.json({ success: true, user });
  } catch (err) { next(err); }
};
 
exports.getRevenue = async (req, res, next) => {
  try {
    const proCount = await Company.countDocuments({ plan: 'pro', status: 'approved' });
    const starterCount = await Company.countDocuments({ plan: 'starter', status: 'approved' });
    const thisMonth = (proCount * 1999 + starterCount * 899);
    const totalArr = thisMonth * 12;
    const projected = Math.round(thisMonth * 1.12); // 12% MoM growth estimate
 
    // Build last 6 months trend (simplified — in production, aggregate from payment records)
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      months.push({
        label: d.toLocaleDateString('en-IN', { month: 'short' }),
        amount: Math.round(thisMonth * (0.65 + (5 - i) * 0.07)),
      });
    }
 
    res.json({ success: true, thisMonth, projected, totalArr, proCount, starterCount, monthly: months });
  } catch (err) { next(err); }
};
