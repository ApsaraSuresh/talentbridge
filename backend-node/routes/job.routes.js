// backend-node/routes/job.routes.js
const express  = require('express');
const router   = express.Router();
const axios    = require('axios');
const { protect, restrictTo } = require('../middleware/auth.middleware');
const { Job, Company }        = require('../models/schemas');

// ─── GET /api/jobs ────────────────────────────────────────────────────────────
// Public. Query params: page, limit, search, experience, company, role, datePosted
// If ?recruiter=true and user is logged in, returns only that recruiter's jobs.
router.get('/', async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search, experience, datePosted, recruiter } = req.query;
    const safeLimit = Math.min(Number(limit), 50);

    const query = { isActive: true };

    // Recruiter sees their own jobs (including inactive)
    if (recruiter === 'true') {
      if (!req.headers.authorization) return res.status(401).json({ success: false, message: 'Login required' });
      // Decode token manually (lightweight — no full protect middleware here)
      const jwt     = require('jsonwebtoken');
      const token   = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      delete query.isActive;                 // show paused jobs to their owner
      query.recruiterId = decoded.id;
    }

    if (search) {
      query.$or = [
        { title:       new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') },
      ];
    }
    if (experience !== undefined && experience !== '') {
      query.experienceMin = { $lte: Number(experience) };
    }
    if (datePosted) {
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - Number(datePosted));
      query.createdAt = { $gte: cutoff };
    }

    const total = await Job.countDocuments(query);
    const jobs  = await Job.find(query)
      .populate('companyId', 'name logo industry website')
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * safeLimit)
      .limit(safeLimit);

    res.json({ success: true, jobs, total, totalPages: Math.ceil(total / safeLimit) });
  } catch (err) { next(err); }
});

// ─── GET /api/jobs/match/me ───────────────────────────────────────────────────
// Protected — seeker only. Sends all active jobs to Flask and returns them
// sorted by AI match score descending.
router.get('/match/me', protect, restrictTo('seeker'), async (req, res, next) => {
  try {
    const seeker = req.user;
    const jobs   = await Job.find({ isActive: true })
      .populate('companyId', 'name logo industry')
      .limit(100);

    // Calculate total experience years from experience array
    const expYears = (seeker.experience || []).reduce((sum, e) => {
      if (!e.startDate) return sum;
      const start = new Date(e.startDate);
      const end   = e.isPresent ? new Date() : (e.endDate ? new Date(e.endDate) : new Date());
      return sum + Math.max(0, (end - start) / (1000 * 60 * 60 * 24 * 365));
    }, 0);

    const eduLevel = seeker.education?.[0]?.degree
      ?.toLowerCase().replace(/[.\s]/g, '') || 'other';

    let results = [];
    try {
      const { data } = await axios.post(
        `${process.env.FLASK_URL || 'http://localhost:8000'}/match-jobs-bulk`,
        {
          seeker: {
            skills:         seeker.skills || [],
            experienceYears: Math.round(expYears * 10) / 10,
            educationLevel:  eduLevel,
          },
          jobs: jobs.map(j => ({
            _id:           j._id,
            requiredSkills: j.requiredSkills,
            experienceMin:  j.experienceMin,
            experienceMax:  j.experienceMax,
            description:    j.description,
          })),
        },
        { timeout: 15000 }
      );
      results = data.results || [];
    } catch (flaskErr) {
      console.warn('Flask match-jobs-bulk failed (non-fatal):', flaskErr.message);
      // Return jobs unscored if Flask is down
      return res.json({ success: true, jobs, results: [] });
    }

    // Sort jobs by score
    const scoreMap = {};
    results.forEach(r => { scoreMap[r._id.toString()] = r; });
    const sorted = [...jobs].sort(
      (a, b) => (scoreMap[b._id.toString()]?.score || 0) - (scoreMap[a._id.toString()]?.score || 0)
    );

    res.json({ success: true, jobs: sorted, results });
  } catch (err) { next(err); }
});

// ─── GET /api/jobs/:id ────────────────────────────────────────────────────────
// Public — single job detail.
router.get('/:id', async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate('companyId', 'name logo industry website description headquarters size');
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });
    res.json({ success: true, job });
  } catch (err) { next(err); }
});

// ─── POST /api/jobs ───────────────────────────────────────────────────────────
// Protected — recruiter with an approved + subscribed company.
router.post('/', protect, restrictTo('recruiter'), async (req, res, next) => {
  try {
    const company = await Company.findOne({ recruiterId: req.user._id, status: 'approved' });
    if (!company)
      return res.status(403).json({ success: false, message: 'Your company must be approved before posting jobs.' });
    if (!company.plan)
      return res.status(403).json({ success: false, message: 'Active subscription required to post jobs.' });

    const {
      title, department, location, type,
      experienceMin, experienceMax,
      salaryMin, salaryMax,
      description, eligibility, requiredSkills, applyLink,
    } = req.body;

    if (!title || !location)
      return res.status(400).json({ success: false, message: 'title and location are required' });

    const job = await Job.create({
      companyId:   company._id,
      recruiterId: req.user._id,
      title, department, location,
      type:          type          || 'full-time',
      experienceMin: Number(experienceMin) || 0,
      experienceMax: Number(experienceMax) || 0,
      salaryMin, salaryMax,
      description, eligibility,
      requiredSkills: Array.isArray(requiredSkills)
        ? requiredSkills
        : (requiredSkills || '').split(',').map(s => s.trim()).filter(Boolean),
      applyLink,
    });

    const populated = await job.populate('companyId', 'name logo');
    res.status(201).json({ success: true, job: populated });
  } catch (err) { next(err); }
});

// ─── PUT /api/jobs/:id ────────────────────────────────────────────────────────
// Protected — recruiter who owns the job.
router.put('/:id', protect, restrictTo('recruiter'), async (req, res, next) => {
  try {
    const job = await Job.findOne({ _id: req.params.id, recruiterId: req.user._id });
    if (!job) return res.status(404).json({ success: false, message: 'Job not found or access denied' });

    const allowed = [
      'title', 'department', 'location', 'type',
      'experienceMin', 'experienceMax', 'salaryMin', 'salaryMax',
      'description', 'eligibility', 'requiredSkills', 'applyLink', 'isActive',
    ];
    allowed.forEach(f => {
      if (req.body[f] !== undefined) {
        job[f] = (f === 'requiredSkills' && typeof req.body[f] === 'string')
          ? req.body[f].split(',').map(s => s.trim()).filter(Boolean)
          : req.body[f];
      }
    });
    await job.save();

    const populated = await job.populate('companyId', 'name logo');
    res.json({ success: true, job: populated });
  } catch (err) { next(err); }
});

// ─── DELETE /api/jobs/:id ─────────────────────────────────────────────────────
// Protected — recruiter who owns the job (soft-deletes via isActive = false).
router.delete('/:id', protect, restrictTo('recruiter'), async (req, res, next) => {
  try {
    const job = await Job.findOne({ _id: req.params.id, recruiterId: req.user._id });
    if (!job) return res.status(404).json({ success: false, message: 'Job not found or access denied' });
    job.isActive = false;
    await job.save();
    res.json({ success: true, message: 'Job removed' });
  } catch (err) { next(err); }
});

module.exports = router;