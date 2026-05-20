// ─────────────────────────────────────────────────
// backend-node/controllers/user.controller.js
// ─────────────────────────────────────────────────

const { User } = require('../models/schemas');
const cloudinary = require('../utils/cloudinary');
const axios = require('axios');

exports.getProfile = async (req, res) => {
  res.json({ success: true, user: req.user });
};

exports.updateProfile = async (req, res, next) => {
  try {
    const allowed = ['firstName','middleName','lastName','phone','country','state','city','skills','education','experience','certifications','achievements','profilePhoto'];
    const updates = {};
    allowed.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });
    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    res.json({ success: true, user });
  } catch (err) { next(err); }
};

exports.completeOnboarding = async (req, res, next) => {
  try {
    const { firstName, middleName, lastName, phone, country, state, city, education, experience, skills, profilePhoto, resume } = req.body;
    const user = await User.findByIdAndUpdate(req.user._id, {
      firstName, middleName, lastName, phone, country, state, city,
      education, experience, skills, profilePhoto, resume,
      onboardingComplete: true,
    }, { new: true });
    res.json({ success: true, user });
  } catch (err) { next(err); }
};

exports.uploadPhoto = async (req, res, next) => {
  try {
    const result = await cloudinary.uploader.upload(req.file.path, { folder: 'talentbridge/photos', transformation: [{ width: 400, height: 400, crop: 'fill', gravity: 'face' }] });
    res.json({ success: true, url: result.secure_url });
  } catch (err) { next(err); }
};

exports.uploadResume = async (req, res, next) => {
  try {
    const result = await cloudinary.uploader.upload(req.file.path, { folder: 'talentbridge/resumes', resource_type: 'raw' });
    const resumeUrl = result.secure_url;
    // Trigger Flask AI parsing
    let parsedSkills = [];
    try {
      const parseRes = await axios.post(`${process.env.FLASK_URL}/parse-resume`, { resumeUrl });
      parsedSkills = parseRes.data.skills || [];
      await User.findByIdAndUpdate(req.user._id, { resume: resumeUrl, resumeText: parseRes.data.extractedText, parsedSkills });
    } catch { await User.findByIdAndUpdate(req.user._id, { resume: resumeUrl }); }
    res.json({ success: true, url: resumeUrl, parsedSkills });
  } catch (err) { next(err); }
};

