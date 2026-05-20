// ─────────────────────────────────────────────────
// backend-node/controllers/job.controller.js
// ─────────────────────────────────────────────────

const { Job, Application } = require('../models/schemas');
const axios = require('axios');

exports.getJobs = async (req, res, next) => {
  try {
    const { page=1, limit=10, search, experience, company, role, datePosted, recruiter } = req.query;
    const query = { isActive: true };
    if (recruiter) query.recruiterId = req.user._id;
    if (search) query.$or = [{ title: new RegExp(search,'i') }, { description: new RegExp(search,'i') }];
    if (experience !== undefined) query.experienceMin = { $lte: Number(experience) };
    if (datePosted) {
      const d = new Date();
      d.setDate(d.getDate() - Number(datePosted));
      query.createdAt = { $gte: d };
    }
    const total = await Job.countDocuments(query);
    const jobs = await Job.find(query)
      .populate('companyId', 'name logo industry')
      .sort({ createdAt: -1 })
      .skip((page-1)*limit).limit(Number(limit));
    res.json({ success: true, jobs, totalPages: Math.ceil(total/limit), total });
  } catch (err) { next(err); }
};

exports.getMatchedJobs = async (req, res, next) => {
  try {
    const user = req.user;
    const jobs = await Job.find({ isActive: true }).populate('companyId','name logo').limit(50);
    const { data } = await axios.post(`${process.env.FLASK_URL}/match-jobs-bulk`, {
      seeker: { skills: user.skills, experienceYears: 0, educationLevel: user.education?.[0]?.degree || 'other' },
      jobs: jobs.map(j => ({ _id: j._id, requiredSkills: j.requiredSkills, experienceMin: j.experienceMin, experienceMax: j.experienceMax, description: j.description })),
    });
    const scoreMap = {};
    data.results?.forEach(r => { scoreMap[r._id] = r; });
    const sorted = jobs.sort((a,b) => (scoreMap[b._id]?.score||0) - (scoreMap[a._id]?.score||0));
    res.json({ success: true, jobs: sorted, results: data.results });
  } catch (err) { next(err); }
};
