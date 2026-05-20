// backend-node/routes/payment.routes.js
const express   = require('express');
const router    = express.Router();
const crypto    = require('crypto');
const Razorpay  = require('razorpay');
const { protect, restrictTo } = require('../middleware/auth.middleware');
const { Company } = require('../models/schemas');

const getRazorpay = () => new Razorpay({
  key_id:     process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

const PLAN_AMOUNTS = { starter: 89900, pro: 199900 }; // paise (₹899, ₹1999)

// ─── POST /api/payments/create-order ─────────────────────────────────────────
router.post('/create-order', protect, restrictTo('recruiter'), async (req, res, next) => {
  try {
    const { plan } = req.body;
    if (!PLAN_AMOUNTS[plan])
      return res.status(400).json({ success: false, message: 'plan must be "starter" or "pro"' });

    const order = await getRazorpay().orders.create({
      amount:   PLAN_AMOUNTS[plan],
      currency: 'INR',
      receipt:  `tb_${req.user._id}_${Date.now()}`,
      notes:    { userId: req.user._id.toString(), plan },
    });

    res.json({ success: true, orderId: order.id, amount: order.amount, currency: order.currency });
  } catch (err) { next(err); }
});

// ─── POST /api/payments/verify ────────────────────────────────────────────────
router.post('/verify', protect, restrictTo('recruiter'), async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, plan } = req.body;

    // Verify Razorpay signature
    const body      = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expected  = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex');

    if (expected !== razorpay_signature)
      return res.status(400).json({ success: false, message: 'Payment signature verification failed' });

    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 1);

    const company = await Company.findOneAndUpdate(
      { recruiterId: req.user._id },
      { plan, planExpiresAt: expiresAt, razorpaySubscriptionId: razorpay_payment_id },
      { new: true }
    );

    if (!company)
      return res.status(404).json({ success: false, message: 'Company not found for this recruiter' });

    res.json({ success: true, company, message: 'Payment verified and plan activated' });
  } catch (err) { next(err); }
});

// ─── POST /api/payments/webhook ───────────────────────────────────────────────
// Razorpay sends events here (subscription.charged, payment.failed, etc.)
// Verify the X-Razorpay-Signature header before processing.
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const body      = req.body.toString();
    const expected  = crypto
      .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex');

    if (expected !== signature) return res.status(400).json({ error: 'Invalid signature' });

    const event = JSON.parse(body);
    // Handle subscription renewal
    if (event.event === 'subscription.charged') {
      const notes = event.payload?.subscription?.entity?.notes || {};
      if (notes.plan && notes.userId) {
        const expiresAt = new Date();
        expiresAt.setMonth(expiresAt.getMonth() + 1);
        await Company.findOneAndUpdate(
          { recruiterId: notes.userId },
          { plan: notes.plan, planExpiresAt: expiresAt }
        );
      }
    }
    res.json({ received: true });
  } catch (err) {
    console.error('Webhook error:', err.message);
    res.status(400).json({ error: 'Webhook processing failed' });
  }
});

module.exports = router;