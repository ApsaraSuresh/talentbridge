// backend-node/controllers/application.controller.js

const { Application, Job, User } = require('../models/schemas');
const axios = require('axios');
const XLSX = require('xlsx');
 
exports.apply = async (req, res, next) => {
  try {
    const { jobId } = req.body;
    const seeker = req.user;
 
    // Prevent duplicate applications
    const existing = await Application.findOne({ jobId, seekerId: seeker._id });
    if (existing) return res.status(400).json({ success: false, message: 'Already applied to this job' });
 
    const job = await Job.findById(jobId).populate('companyId');
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });
 
    // Get AI match score from Flask
    let matchScore = null;
    let matchBreakdown = {};
    try {
      const { data } = await axios.post(`${process.env.FLASK_URL}/match-job`, {
        seekerSkills: seeker.skills || [],
        experienceYears: 0, // calculate from experience array
        educationLevel: seeker.education?.[0]?.degree || 'other',
        jobRequiredSkills: job.requiredSkills || [],
        jobExpMin: job.experienceMin || 0,
        jobExpMax: job.experienceMax || 0,
        jobDescription: job.description || '',
      });
      matchScore = data.score;
      matchBreakdown = data.breakdown;
    } catch (e) { /* Flask not available — skip scoring */ }
 
    const application = await Application.create({
      jobId,
      seekerId: seeker._id,
      recruiterId: job.recruiterId,
      matchScore,
      matchBreakdown,
    });
 
    // Increment job applicant count
    await Job.findByIdAndUpdate(jobId, { $inc: { applicantCount: 1 } });
 
    res.status(201).json({ success: true, application });
  } catch (err) { next(err); }
};
 
exports.getMyApplications = async (req, res, next) => {
  try {
    const applications = await Application.find({ seekerId: req.user._id })
      .populate({ path: 'jobId', populate: { path: 'companyId', select: 'name logo' } })
      .sort({ appliedAt: -1 });
    res.json({ success: true, applications: applications.map(a => ({
      ...a.toObject(),
      job: a.jobId,
    })) });
  } catch (err) { next(err); }
};
 
exports.getCandidates = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    // Verify job belongs to recruiter
    const job = await Job.findOne({ _id: jobId, recruiterId: req.user._id });
    if (!job) return res.status(403).json({ success: false, message: 'Access denied' });
 
    const applications = await Application.find({ jobId })
      .populate('seekerId', '-password -resumeText')
      .sort({ matchScore: -1 });
 
    res.json({ success: true, applications: applications.map(a => ({
      ...a.toObject(),
      seeker: a.seekerId,
    })) });
  } catch (err) { next(err); }
};
 
exports.updateStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const app = await Application.findById(req.params.id);
    if (!app) return res.status(404).json({ success: false, message: 'Application not found' });
    if (app.recruiterId.toString() !== req.user._id.toString())
      return res.status(403).json({ success: false, message: 'Access denied' });
 
    app.status = status;
    await app.save();
 
    // Send email notification to seeker
    // sendStatusEmail(app.seekerId, status, app.jobId);
 
    res.json({ success: true, application: app });
  } catch (err) { next(err); }
};
 
exports.getContact = async (req, res, next) => {
  try {
    const app = await Application.findById(req.params.id).populate('seekerId', 'firstName lastName email phone');
    if (!app) return res.status(404).json({ success: false, message: 'Not found' });
    if (app.recruiterId.toString() !== req.user._id.toString())
      return res.status(403).json({ success: false, message: 'Access denied' });
    if (app.status !== 'accepted')
      return res.status(403).json({ success: false, message: 'Can only view contact after acceptance' });
 
    const seeker = app.seekerId;
    res.json({ success: true, name: `${seeker.firstName} ${seeker.lastName}`, email: seeker.email, phone: seeker.phone });
  } catch (err) { next(err); }
};
 
exports.exportExcel = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const { ids } = req.query;
 
    const query = { jobId };
    if (ids) query._id = { $in: ids.split(',') };
 
    const applications = await Application.find(query)
      .populate('seekerId', 'firstName lastName email phone city state skills education experience');
 
    const rows = applications.map(a => {
      const s = a.seekerId;
      return {
        'Name': `${s.firstName || ''} ${s.lastName || ''}`.trim(),
        'Email': s.email,
        'Phone': s.phone || '',
        'Location': [s.city, s.state].filter(Boolean).join(', '),
        'Skills': (s.skills || []).join(', '),
        'Match Score': a.matchScore ? `${a.matchScore}%` : 'N/A',
        'Status': a.status,
        'Applied On': new Date(a.appliedAt).toLocaleDateString('en-IN'),
        'Education': s.education?.[0] ? `${s.education[0].degree} — ${s.education[0].institution}` : '',
        'Experience': s.experience?.[0] ? `${s.experience[0].jobRole} at ${s.experience[0].company}` : 'Fresher',
      };
    });
 
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Candidates');
 
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Disposition', `attachment; filename="candidates-${jobId}.xlsx"`);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  } catch (err) { next(err); }
};