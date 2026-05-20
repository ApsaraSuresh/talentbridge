// backend-node/routes/company.routes.js
const express  = require('express');
const router   = express.Router();
const { protect, restrictTo } = require('../middleware/auth.middleware');
const { uploadSingle }        = require('../middleware/upload.middleware');
const { Company }             = require('../models/schemas');

// ─── POST /api/companies ──────────────────────────────────────────────────────
router.post('/', protect, restrictTo('recruiter'), async (req, res, next) => {
  try {
    const existing = await Company.findOne({ recruiterId: req.user._id });
    if (existing)
      return res.status(400).json({ success: false, message: 'Company already registered for this account' });

    const {
      name, industry, website, size, description,
      headquarters, gstin, panNumber,
    } = req.body;
    if (!name || !industry)
      return res.status(400).json({ success: false, message: 'name and industry are required' });

    const company = await Company.create({
      recruiterId: req.user._id,
      name, industry, website, size, description,
      headquarters, gstin, panNumber,
      status: 'pending',
    });
    res.status(201).json({ success: true, company });
  } catch (err) { next(err); }
});

// ─── GET /api/companies/my ────────────────────────────────────────────────────
router.get('/my', protect, restrictTo('recruiter'), async (req, res, next) => {
  try {
    const company = await Company.findOne({ recruiterId: req.user._id });
    res.json({ success: true, company: company || null });
  } catch (err) { next(err); }
});

// ─── GET /api/companies/:id ───────────────────────────────────────────────────
router.get('/:id', async (req, res, next) => {
  try {
    const company = await Company.findById(req.params.id).select('-gstin -panNumber -verificationDocs');
    if (!company) return res.status(404).json({ success: false, message: 'Company not found' });
    res.json({ success: true, company });
  } catch (err) { next(err); }
});

// ─── PUT /api/companies/:id ───────────────────────────────────────────────────
router.put('/:id', protect, restrictTo('recruiter'), async (req, res, next) => {
  try {
    const company = await Company.findOne({ _id: req.params.id, recruiterId: req.user._id });
    if (!company) return res.status(403).json({ success: false, message: 'Access denied' });

    const allowed = ['name', 'industry', 'website', 'size', 'description', 'headquarters', 'gstin', 'panNumber'];
    allowed.forEach(f => { if (req.body[f] !== undefined) company[f] = req.body[f]; });
    await company.save();
    res.json({ success: true, company });
  } catch (err) { next(err); }
});

// ─── POST /api/companies/:id/logo ─────────────────────────────────────────────
router.post('/:id/logo', protect, restrictTo('recruiter'), uploadSingle('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });
    const company = await Company.findOneAndUpdate(
      { _id: req.params.id, recruiterId: req.user._id },
      { logo: req.file.path },
      { new: true }
    );
    if (!company) return res.status(403).json({ success: false, message: 'Access denied' });
    res.json({ success: true, url: req.file.path, company });
  } catch (err) { next(err); }
});

module.exports = router;