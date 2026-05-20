// backend-node/middleware/auth.middleware.js
const jwt  = require('jsonwebtoken');
const { User } = require('../models/schemas');

// ─── protect ─────────────────────────────────────────────────────────────────
// Verifies the Bearer JWT in the Authorization header.
// Attaches the full user document to req.user on success.
exports.protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Not authenticated. Please log in.' });
    }

    const token   = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select('-password -passwordResetToken -passwordResetExpires');
    if (!user) {
      return res.status(401).json({ success: false, message: 'User no longer exists.' });
    }

    if (user.isActive === false) {
      return res.status(403).json({ success: false, message: 'Account suspended. Contact support.' });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Session expired. Please log in again.' });
    }
    return res.status(401).json({ success: false, message: 'Invalid token.' });
  }
};

// ─── restrictTo ──────────────────────────────────────────────────────────────
// Usage: router.post('/admin-only', protect, restrictTo('admin'), handler)
//        router.post('/recruiter-only', protect, restrictTo('recruiter', 'admin'), handler)
exports.restrictTo = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: `Access denied. Required role: ${roles.join(' or ')}.`,
    });
  }
  next();
};