// backend-node/routes/application.routes.js
const express  = require('express');
const router   = express.Router();
const axios    = require('axios');
const XLSX     = require('xlsx');
const { protect, restrictTo } = require('../middleware/auth.middleware');
const { Application, Job, User } = require('../models/schemas');
const { createNotification }     = require('./notification.routes');

// ─── POST /api/applications ───────────────────────────────────────────────────
// Seeker applies to a job. Triggers AI match score from Flask.
router.post('/', protect, restrictTo('seeker'), async (req, res, next) => {
  try {
    const { jobId } = req.body;
    if (!jobId) return res.status(400).json({ success: false, message: 'jobId required' });

    const existing = await Application.findOne({ jobId, seekerId: req.user._id });
    if (existing) return res.status(400).json({ success: false, message: 'Already applied to this job' });

    const job = await Job.findById(jobId).populate('companyId', 'name');
    if (!job || !job.isActive) return res.status(404).json({ success: false, message: 'Job not found' });

    // Calculate experience years from the seeker's profile
    const seeker   = req.user;
    const expYears = (seeker.experience || []).reduce((sum, e) => {
      if (!e.startDate) return sum;
      const start = new Date(e.startDate);
      const end   = e.isPresent ? new Date() : (e.endDate ? new Date(e.endDate) : new Date());
      return sum + Math.max(0, (end - start) / (1000 * 60 * 60 * 24 * 365));
    }, 0);

    // Get AI match score
    let matchScore    = null;
    let matchBreakdown = {};
    try {
      const { data } = await axios.post(
        `${process.env.FLASK_URL || 'http://localhost:8000'}/match-job`,
        {
          seekerSkills:     seeker.skills || [],
          experienceYears:  Math.round(expYears * 10) / 10,
          educationLevel:   seeker.education?.[0]?.degree?.toLowerCase().replace(/[.\s]/g, '') || 'other',
          jobRequiredSkills: job.requiredSkills || [],
          jobExpMin:        job.experienceMin || 0,
          jobExpMax:        job.experienceMax || 0,
          jobDescription:   job.description  || '',
        },
        { timeout: 10000 }
      );
      matchScore     = data.score;
      matchBreakdown = data.breakdown || {};
    } catch (flaskErr) {
      console.warn('Flask match-job skipped (non-fatal):', flaskErr.message);
    }

    const application = await Application.create({
      jobId,
      seekerId:    seeker._id,
      recruiterId: job.recruiterId,
      matchScore,
      matchBreakdown,
    });

    // Increment applicant counter on the job
    await Job.findByIdAndUpdate(jobId, { $inc: { applicantCount: 1 } });

    // Notify the recruiter
    createNotification(
      job.recruiterId,
      'application_status',
      `New application — ${job.title}`,
      `${seeker.firstName || seeker.email} applied to ${job.title}`,
      application._id
    );

    res.status(201).json({ success: true, application });
  } catch (err) { next(err); }
});

// ─── GET /api/applications/my ─────────────────────────────────────────────────
// Seeker's own applications with job + company info.
router.get('/my', protect, restrictTo('seeker'), async (req, res, next) => {
  try {
    const applications = await Application.find({ seekerId: req.user._id })
      .populate({
        path:     'jobId',
        populate: { path: 'companyId', select: 'name logo' },
      })
      .sort({ appliedAt: -1 });

    res.json({
      success:      true,
      applications: applications.map(a => ({ ...a.toObject(), job: a.jobId })),
    });
  } catch (err) { next(err); }
});

// ─── GET /api/applications/job/:jobId ────────────────────────────────────────
// Recruiter gets all candidates for one of their jobs, sorted by match score.
router.get('/job/:jobId', protect, restrictTo('recruiter'), async (req, res, next) => {
  try {
    const job = await Job.findOne({ _id: req.params.jobId, recruiterId: req.user._id });
    if (!job) return res.status(403).json({ success: false, message: 'Job not found or access denied' });

    const applications = await Application.find({ jobId: req.params.jobId })
      .populate('seekerId', '-password -passwordResetToken -passwordResetExpires -resumeText')
      .sort({ matchScore: -1, appliedAt: -1 });

    res.json({
      success:      true,
      applications: applications.map(a => ({ ...a.toObject(), seeker: a.seekerId })),
    });
  } catch (err) { next(err); }
});

// ─── PUT /api/applications/:id/status ────────────────────────────────────────
// Recruiter updates status: pending | viewed | accepted | rejected
router.put('/:id/status', protect, restrictTo('recruiter'), async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ['pending', 'viewed', 'accepted', 'rejected'];
    if (!validStatuses.includes(status))
      return res.status(400).json({ success: false, message: `status must be one of: ${validStatuses.join(', ')}` });

    const app = await Application.findById(req.params.id).populate('jobId', 'title companyId');
    if (!app) return res.status(404).json({ success: false, message: 'Application not found' });
    if (app.recruiterId.toString() !== req.user._id.toString())
      return res.status(403).json({ success: false, message: 'Access denied' });

    app.status = status;
    await app.save();

    // Notify the seeker of status change
    const statusMessages = {
      viewed:   'A recruiter viewed your application',
      accepted: '🎉 Your application was accepted!',
      rejected: 'Your application status was updated',
    };
    if (statusMessages[status]) {
      const jobTitle = app.jobId?.title || 'a job';
      createNotification(
        app.seekerId,
        'application_status',
        statusMessages[status],
        `${jobTitle}: ${statusMessages[status]}`,
        app._id
      );
    }

    res.json({ success: true, application: app });
  } catch (err) { next(err); }
});

// ─── GET /api/applications/:id/contact ───────────────────────────────────────
// Recruiter can only view seeker contact AFTER setting status to 'accepted'.
router.get('/:id/contact', protect, restrictTo('recruiter'), async (req, res, next) => {
  try {
    const app = await Application.findById(req.params.id)
      .populate('seekerId', 'firstName lastName email phone');
    if (!app) return res.status(404).json({ success: false, message: 'Application not found' });
    if (app.recruiterId.toString() !== req.user._id.toString())
      return res.status(403).json({ success: false, message: 'Access denied' });
    if (app.status !== 'accepted')
      return res.status(403).json({ success: false, message: 'Contact details are only available after acceptance' });

    const s = app.seekerId;
    res.json({
      success: true,
      name:    `${s.firstName || ''} ${s.lastName || ''}`.trim(),
      email:   s.email,
      phone:   s.phone || null,
    });
  } catch (err) { next(err); }
});

// ─── GET /api/applications/job/:jobId/export ─────────────────────────────────
// Recruiter exports selected (or all) candidates as an Excel file.
router.get('/job/:jobId/export', protect, restrictTo('recruiter'), async (req, res, next) => {
  try {
    const job = await Job.findOne({ _id: req.params.jobId, recruiterId: req.user._id });
    if (!job) return res.status(403).json({ success: false, message: 'Access denied' });

    const query = { jobId: req.params.jobId };
    if (req.query.ids) query._id = { $in: req.query.ids.split(',') };

    const applications = await Application.find(query)
      .populate('seekerId', 'firstName lastName email phone city state skills education experience');

    const rows = applications.map(a => {
      const s = a.seekerId;
      return {
        'Name':          `${s.firstName || ''} ${s.lastName || ''}`.trim(),
        'Email':         s.email,
        'Phone':         s.phone || '',
        'Location':      [s.city, s.state].filter(Boolean).join(', '),
        'Skills':        (s.skills || []).join(', '),
        'Match Score':   a.matchScore != null ? `${a.matchScore}%` : 'N/A',
        'Status':        a.status,
        'Applied On':    new Date(a.appliedAt).toLocaleDateString('en-IN'),
        'Education':     s.education?.[0]
          ? `${s.education[0].degree || ''} — ${s.education[0].institution || ''}`
          : '',
        'Experience':    s.experience?.[0]
          ? `${s.experience[0].jobRole || ''} at ${s.experience[0].company || ''}`
          : 'Fresher',
      };
    });

    const ws = XLSX.utils.json_to_sheet(rows);
    // Auto-width columns
    const colWidths = Object.keys(rows[0] || {}).map(key => ({
      wch: Math.max(key.length, ...rows.map(r => String(r[key] || '').length), 10),
    }));
    ws['!cols'] = colWidths;

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Candidates');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Disposition', `attachment; filename="candidates-${job.title.replace(/\s+/g, '-')}.xlsx"`);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  } catch (err) { next(err); }
});

module.exports = router;