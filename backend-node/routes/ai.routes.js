// backend-node/routes/ai.routes.js
// Thin proxy layer between the React frontend and the Flask AI microservice.
// All routes are protected — only authenticated users can trigger AI operations.

const express = require('express');
const router  = express.Router();
const axios   = require('axios');
const { protect } = require('../middleware/auth.middleware');

const FLASK = () => process.env.FLASK_URL || 'http://localhost:8000';

// ─── POST /api/ai/parse-resume ────────────────────────────────────────────────
// Body: { resumeUrl: "https://cloudinary.com/..." }
// Returns: { skills, education, experienceYears, extractedText }
router.post('/parse-resume', protect, async (req, res, next) => {
  try {
    const { resumeUrl } = req.body;
    if (!resumeUrl) return res.status(400).json({ success: false, message: 'resumeUrl required' });

    const { data } = await axios.post(`${FLASK()}/parse-resume`, { resumeUrl }, { timeout: 30000 });
    res.json(data);
  } catch (err) {
    if (err.code === 'ECONNREFUSED')
      return res.status(503).json({ success: false, message: 'AI service is currently unavailable. Please try again shortly.' });
    next(err);
  }
});

// ─── POST /api/ai/match-job ───────────────────────────────────────────────────
// Body: { seekerSkills, experienceYears, educationLevel, jobRequiredSkills, jobExpMin, jobExpMax, jobDescription }
// Returns: { score, breakdown: { skills, experience, qualification } }
router.post('/match-job', protect, async (req, res, next) => {
  try {
    const { data } = await axios.post(`${FLASK()}/match-job`, req.body, { timeout: 10000 });
    res.json(data);
  } catch (err) {
    if (err.code === 'ECONNREFUSED')
      return res.status(503).json({ success: false, message: 'AI service unavailable' });
    next(err);
  }
});

// ─── GET /api/ai/health ───────────────────────────────────────────────────────
// Quick health check to see if Flask is reachable.
router.get('/health', async (req, res) => {
  try {
    const { data } = await axios.get(`${FLASK()}/health`, { timeout: 3000 });
    res.json({ success: true, flask: data });
  } catch {
    res.status(503).json({ success: false, message: 'Flask AI service is not reachable' });
  }
});

module.exports = router;