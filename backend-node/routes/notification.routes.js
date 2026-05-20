// backend-node/routes/notification.routes.js
// In-app notification system — created by the platform on key events:
//   • Application status changes  (pending → viewed → accepted / rejected)
//   • New matching jobs posted
//   • Recruiter approved / rejected by admin
//   • Subscription renewal / expiry warnings
//
// All routes are protected — a user can only read/manage their own notifications.

const express = require('express');
const router  = express.Router();
const mongoose = require('mongoose');
const { protect } = require('../middleware/auth.middleware');
const { Notification } = require('../models/schemas');

// Every route requires authentication
router.use(protect);

// ════════════════════════════════════════════════════════════════════════════
// GET /api/notifications
// Returns the current user's notifications, newest first.
// Query params:
//   page      – page number (default 1)
//   limit     – per page (default 20, max 100)
//   unreadOnly – "true" to return only unread notifications
// ════════════════════════════════════════════════════════════════════════════
router.get('/', async (req, res, next) => {
  try {
    const { page = 1, limit = 20, unreadOnly } = req.query;
    const safeLimit = Math.min(Number(limit), 100);

    const query = { userId: req.user._id };
    if (unreadOnly === 'true') query.isRead = false;

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(query)
        .sort({ createdAt: -1 })
        .skip((Number(page) - 1) * safeLimit)
        .limit(safeLimit),
      Notification.countDocuments(query),
      Notification.countDocuments({ userId: req.user._id, isRead: false }),
    ]);

    res.json({
      success: true,
      notifications,
      total,
      unreadCount,
      totalPages: Math.ceil(total / safeLimit),
      page:       Number(page),
    });
  } catch (err) { next(err); }
});

// ════════════════════════════════════════════════════════════════════════════
// GET /api/notifications/unread-count
// Lightweight endpoint — used by the nav bell to show the badge count.
// The frontend polls this every 30 s or uses a socket instead.
// ════════════════════════════════════════════════════════════════════════════
router.get('/unread-count', async (req, res, next) => {
  try {
    const count = await Notification.countDocuments({
      userId: req.user._id,
      isRead: false,
    });
    res.json({ success: true, count });
  } catch (err) { next(err); }
});

// ════════════════════════════════════════════════════════════════════════════
// PUT /api/notifications/:id/read
// Mark a single notification as read.
// ════════════════════════════════════════════════════════════════════════════
router.put('/:id/read', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id))
      return res.status(400).json({ success: false, message: 'Invalid notification id' });

    const notif = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },   // ensure ownership
      { isRead: true },
      { new: true }
    );

    if (!notif)
      return res.status(404).json({ success: false, message: 'Notification not found' });

    res.json({ success: true, notification: notif });
  } catch (err) { next(err); }
});

// ════════════════════════════════════════════════════════════════════════════
// PUT /api/notifications/read-all
// Mark ALL of the current user's unread notifications as read in one shot.
// ════════════════════════════════════════════════════════════════════════════
router.put('/read-all', async (req, res, next) => {
  try {
    const result = await Notification.updateMany(
      { userId: req.user._id, isRead: false },
      { isRead: true }
    );
    res.json({ success: true, updatedCount: result.modifiedCount });
  } catch (err) { next(err); }
});

// ════════════════════════════════════════════════════════════════════════════
// DELETE /api/notifications/:id
// Delete a single notification (user can clear individual items).
// ════════════════════════════════════════════════════════════════════════════
router.delete('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id))
      return res.status(400).json({ success: false, message: 'Invalid notification id' });

    const notif = await Notification.findOneAndDelete({
      _id:    req.params.id,
      userId: req.user._id,
    });

    if (!notif)
      return res.status(404).json({ success: false, message: 'Notification not found' });

    res.json({ success: true, message: 'Notification deleted' });
  } catch (err) { next(err); }
});

// ════════════════════════════════════════════════════════════════════════════
// DELETE /api/notifications/clear-all
// Delete ALL notifications for the current user (clear inbox).
// ════════════════════════════════════════════════════════════════════════════
router.delete('/clear-all', async (req, res, next) => {
  try {
    const result = await Notification.deleteMany({ userId: req.user._id });
    res.json({ success: true, deletedCount: result.deletedCount });
  } catch (err) { next(err); }
});

// ════════════════════════════════════════════════════════════════════════════
// INTERNAL HELPER — exported so other controllers can call it directly
// without going through HTTP.
//
// Usage (e.g. inside application.controller.js):
//   const { createNotification } = require('../routes/notification.routes');
//   await createNotification(seekerId, 'application_status', 'Application accepted!',
//     `${company} accepted your application for ${jobTitle}`, applicationId);
// ════════════════════════════════════════════════════════════════════════════
const createNotification = async (userId, type, title, message, relatedId = null) => {
  try {
    return await Notification.create({ userId, type, title, message, relatedId });
  } catch (err) {
    console.error('createNotification error (non-fatal):', err.message);
    return null;
  }
};

module.exports = router;
module.exports.createNotification = createNotification;

// ════════════════════════════════════════════════════════════════════════════
// NOTIFICATION TYPES REFERENCE
// ════════════════════════════════════════════════════════════════════════════
//
// type: 'application_status'
//   → Sent to seeker when recruiter updates application status
//   title:   "Application accepted ✅" | "Application rejected" | "Recruiter viewed your profile"
//   message: "TCS reviewed your application for Senior React Developer"
//   relatedId: applicationId
//
// type: 'new_job'
//   → Sent to all seekers when a recruiter posts to the feed (walk-in / webinar)
//   title:   "Walk-in Drive: Infosys Chennai"
//   message: "Infosys is hosting a walk-in drive for Java developers on 15 Apr"
//   relatedId: postId
//
// type: 'recruiter_approved'
//   → Sent to recruiter when admin approves / rejects their company
//   title:   "Company approved ✅" | "Company registration update"
//   message: "Your company TCS has been approved. You can now post jobs."
//   relatedId: companyId
//
// type: 'subscription'
//   → Sent to recruiter 3 days before plan expiry and on renewal
//   title:   "Plan expiring soon" | "Plan renewed"
//   message: "Your Pro plan expires on 15 Apr. Renew to keep full access."
//   relatedId: companyId
