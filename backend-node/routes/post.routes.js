// backend-node/routes/post.routes.js
// Feed posts — walk-in drives, webinars, announcements created by recruiters
// Consumed by the seeker dashboard feed

const express = require('express');
const router  = express.Router();
const { protect, restrictTo } = require('../middleware/auth.middleware');
const { Post, Company, Notification, User } = require('../models/schemas');

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Push a notification document for every seeker in the DB.
 * Fire-and-forget — we don't await this in the request cycle.
 * In production replace with a job queue (Bull / BullMQ).
 */
const notifyAllSeekers = async (postId, title, message) => {
  try {
    const seekers = await User.find({ role: 'seeker', isActive: { $ne: false } }, '_id');
    const docs = seekers.map(s => ({
      userId:    s._id,
      type:      'new_job',
      title,
      message,
      relatedId: postId,
    }));
    // Bulk-insert in chunks of 500 to avoid large write ops
    const chunkSize = 500;
    for (let i = 0; i < docs.length; i += chunkSize) {
      await Notification.insertMany(docs.slice(i, i + chunkSize), { ordered: false });
    }
  } catch (err) {
    console.error('notifyAllSeekers error (non-fatal):', err.message);
  }
};

// ════════════════════════════════════════════════════════════════════════════
// GET /api/posts
// Public — returns paginated feed for the seeker dashboard.
// Query params:
//   type     – filter by post type: walkin | webinar | announcement | general
//   page     – page number (default 1)
//   limit    – items per page (default 10, max 50)
//   search   – keyword search on title / body
// ════════════════════════════════════════════════════════════════════════════
router.get('/', async (req, res, next) => {
  try {
    const { type, page = 1, limit = 10, search } = req.query;
    const safeLimit = Math.min(Number(limit), 50);

    const query = {};
    if (type && type !== 'all') query.type = type;
    if (search) {
      query.$or = [
        { title: new RegExp(search, 'i') },
        { body:  new RegExp(search, 'i') },
      ];
    }

    const total = await Post.countDocuments(query);
    const posts = await Post.find(query)
      .populate('companyId', 'name logo industry')
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * safeLimit)
      .limit(safeLimit);

    res.json({
      success:    true,
      posts,
      total,
      totalPages: Math.ceil(total / safeLimit),
      page:       Number(page),
    });
  } catch (err) { next(err); }
});

// ════════════════════════════════════════════════════════════════════════════
// GET /api/posts/:id
// Public — single post detail
// ════════════════════════════════════════════════════════════════════════════
router.get('/:id', async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('companyId', 'name logo industry website');
    if (!post) return res.status(404).json({ success: false, message: 'Post not found' });
    res.json({ success: true, post });
  } catch (err) { next(err); }
});

// ════════════════════════════════════════════════════════════════════════════
// POST /api/posts
// Protected — recruiter only (must have an approved + subscribed company)
// Body: { type, title, body, highlight?, tags?, mediaUrl? }
// ════════════════════════════════════════════════════════════════════════════
router.post('/', protect, restrictTo('recruiter'), async (req, res, next) => {
  try {
    const { type, title, body, highlight, tags, mediaUrl } = req.body;

    if (!title || !body)
      return res.status(400).json({ success: false, message: 'title and body are required' });

    // Only allow valid post types
    const validTypes = ['walkin', 'webinar', 'announcement', 'general'];
    if (type && !validTypes.includes(type))
      return res.status(400).json({ success: false, message: `type must be one of: ${validTypes.join(', ')}` });

    // Verify the recruiter has an approved company
    const company = await Company.findOne({ recruiterId: req.user._id, status: 'approved' });
    if (!company)
      return res.status(403).json({
        success: false,
        message: 'Company not approved. Admin must approve your company before you can post.',
      });

    // Pro plan required for posting to the feed
    if (company.plan !== 'pro')
      return res.status(403).json({
        success: false,
        message: 'Feed posting requires the Pro plan. Upgrade your subscription.',
      });

    const post = await Post.create({
      companyId:   company._id,
      recruiterId: req.user._id,
      type:        type || 'general',
      title,
      body,
      highlight:   highlight || '',
      tags:        Array.isArray(tags) ? tags : (tags ? [tags] : []),
      mediaUrl:    mediaUrl || '',
    });

    const populated = await post.populate('companyId', 'name logo industry');

    // Notify all seekers asynchronously — don't block the response
    const typeLabels = { walkin: 'Walk-in Drive', webinar: 'Webinar', announcement: 'Announcement', general: 'New post' };
    notifyAllSeekers(post._id, `${typeLabels[post.type] || 'New post'}: ${title}`, `${company.name} posted: ${title}`);

    res.status(201).json({ success: true, post: populated });
  } catch (err) { next(err); }
});

// ════════════════════════════════════════════════════════════════════════════
// PUT /api/posts/:id
// Protected — recruiter who created the post
// Body: any subset of { type, title, body, highlight, tags, mediaUrl }
// ════════════════════════════════════════════════════════════════════════════
router.put('/:id', protect, restrictTo('recruiter'), async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: 'Post not found' });

    if (post.recruiterId.toString() !== req.user._id.toString())
      return res.status(403).json({ success: false, message: 'You can only edit your own posts' });

    const allowed = ['type', 'title', 'body', 'highlight', 'tags', 'mediaUrl'];
    allowed.forEach(f => { if (req.body[f] !== undefined) post[f] = req.body[f]; });
    await post.save();

    const populated = await post.populate('companyId', 'name logo industry');
    res.json({ success: true, post: populated });
  } catch (err) { next(err); }
});

// ════════════════════════════════════════════════════════════════════════════
// DELETE /api/posts/:id
// Protected — recruiter who created the post OR admin
// ════════════════════════════════════════════════════════════════════════════
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: 'Post not found' });

    const isOwner = post.recruiterId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin)
      return res.status(403).json({ success: false, message: 'Access denied' });

    await post.deleteOne();
    res.json({ success: true, message: 'Post deleted' });
  } catch (err) { next(err); }
});

// ════════════════════════════════════════════════════════════════════════════
// POST /api/posts/:id/like
// Protected (any logged-in user) — increments like counter
// ════════════════════════════════════════════════════════════════════════════
router.post('/:id/like', protect, async (req, res, next) => {
  try {
    const post = await Post.findByIdAndUpdate(
      req.params.id,
      { $inc: { likes: 1 } },
      { new: true }
    );
    if (!post) return res.status(404).json({ success: false, message: 'Post not found' });
    res.json({ success: true, likes: post.likes });
  } catch (err) { next(err); }
});

module.exports = router;
