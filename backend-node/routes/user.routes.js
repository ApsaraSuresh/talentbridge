// backend-node/routes/user.routes.js
const express  = require('express');
const router   = express.Router();
const { protect, restrictTo } = require('../middleware/auth.middleware');
const { uploadSingle }        = require('../middleware/upload.middleware');
const { User }                = require('../models/schemas');
const axios                   = require('axios');
const cloudinary              = require('../utils/cloudinary');

// All routes below require authentication
router.use(protect);

// ─── GET /api/users/profile ──────────────────────────────────────────────────
router.get('/profile', (req, res) => {
  res.json({ success: true, user: req.user });
});

// ─── PUT /api/users/profile ──────────────────────────────────────────────────
router.put('/profile', async (req, res, next) => {
  try {
    const allowed = [
      'firstName', 'middleName', 'lastName', 'phone',
      'country', 'state', 'city',
      'skills', 'education', 'experience',
      'certifications', 'achievements', 'profilePhoto',
    ];
    const updates = {};
    allowed.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    res.json({ success: true, user });
  } catch (err) { next(err); }
});

// ─── PUT /api/users/onboarding ───────────────────────────────────────────────
// Called at the end of the 5-step onboarding wizard.
// Sets onboardingComplete = true so the OnboardingGuard stops redirecting.
router.put('/onboarding', restrictTo('seeker'), async (req, res, next) => {
  try {
    const {
      firstName, middleName, lastName, phone,
      country, state, city,
      education, experience, skills,
      profilePhoto, resume,
    } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        firstName, middleName, lastName, phone,
        country, state, city,
        education, experience, skills,
        profilePhoto, resume,
        onboardingComplete: true,
      },
      { new: true }
    );
    res.json({ success: true, user });
  } catch (err) { next(err); }
});

// ─── POST /api/users/upload/photo ────────────────────────────────────────────
router.post('/upload/photo', uploadSingle('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });
    // Cloudinary URL is on req.file.path (multer-storage-cloudinary sets it)
    const url = req.file.path;
    await User.findByIdAndUpdate(req.user._id, { profilePhoto: url });
    res.json({ success: true, url });
  } catch (err) { next(err); }
});

// ─── POST /api/users/upload/resume ───────────────────────────────────────────
router.post('/upload/resume', restrictTo('seeker'), uploadSingle('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });
    const resumeUrl = req.file.path; // Cloudinary URL

    // Fire-and-forget to Flask AI parser — don't fail upload if Flask is down
    let parsedSkills = [];
    let extractedText = '';
    try {
      const { data } = await axios.post(
        `${process.env.FLASK_URL || 'http://localhost:8000'}/parse-resume`,
        { resumeUrl },
        { timeout: 30000 }
      );
      parsedSkills  = data.skills       || [];
      extractedText = data.extractedText || '';
    } catch (flaskErr) {
      console.warn('Flask parse skipped (non-fatal):', flaskErr.message);
    }

    await User.findByIdAndUpdate(req.user._id, {
      resume:       resumeUrl,
      resumeText:   extractedText,
      parsedSkills,
    });

    res.json({ success: true, url: resumeUrl, parsedSkills });
  } catch (err) { next(err); }
});

// ─── GET /api/users/saved-jobs ───────────────────────────────────────────────
router.get('/saved-jobs', restrictTo('seeker'), async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .populate({ path: 'savedJobs', populate: { path: 'companyId', select: 'name logo' } });
    res.json({ success: true, savedJobs: user.savedJobs || [] });
  } catch (err) { next(err); }
});

// ─── POST /api/users/saved-jobs/:jobId ───────────────────────────────────────
// Toggles save/unsave for a job.
router.post('/saved-jobs/:jobId', restrictTo('seeker'), async (req, res, next) => {
  try {
    const user   = req.user;
    const jobId  = req.params.jobId;
    const saved  = user.savedJobs?.map(id => id.toString()) || [];
    const isSaved = saved.includes(jobId);

    const update = isSaved
      ? { $pull:     { savedJobs: jobId } }
      : { $addToSet: { savedJobs: jobId } };

    await User.findByIdAndUpdate(user._id, update);
    res.json({ success: true, saved: !isSaved });
  } catch (err) { next(err); }
});

// ─── DELETE /api/users/account ───────────────────────────────────────────────
router.delete('/account', async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { isActive: false });
    res.json({ success: true, message: 'Account deactivated.' });
  } catch (err) { next(err); }
});

module.exports = router;