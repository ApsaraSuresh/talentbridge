// ════════════════════════════════════════════════
// backend-node/controllers/payment.controller.js
// ════════════════════════════════════════════════

const Razorpay = require('razorpay');
const crypto = require('crypto');
const { Company } = require('../models/schemas');
 
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});
 
const PLAN_AMOUNTS = { starter: 89900, pro: 199900 }; // in paise (₹899, ₹1999)
 
exports.createOrder = async (req, res, next) => {
  try {
    const { plan } = req.body;
    if (!PLAN_AMOUNTS[plan]) return res.status(400).json({ success: false, message: 'Invalid plan' });
 
    const order = await razorpay.orders.create({
      amount: PLAN_AMOUNTS[plan],
      currency: 'INR',
      receipt: `tb_${req.user._id}_${Date.now()}`,
      notes: { userId: req.user._id.toString(), plan },
    });
 
    res.json({ success: true, orderId: order.id, amount: order.amount, currency: order.currency });
  } catch (err) { next(err); }
};
 
exports.verifyPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, plan } = req.body;
 
    // Verify signature
    const body = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body).digest('hex');
 
    if (expectedSignature !== razorpay_signature)
      return res.status(400).json({ success: false, message: 'Invalid payment signature' });
 
    // Update company plan
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 1);
 
    const company = await Company.findOneAndUpdate(
      { recruiterId: req.user._id },
      { plan, planExpiresAt: expiresAt, razorpaySubscriptionId: razorpay_payment_id },
      { new: true }
    );
 
    res.json({ success: true, company, message: 'Payment verified and plan activated' });
  } catch (err) { next(err); }
};
 
exports.handleWebhook = async (req, res) => {
  // Verify webhook signature and handle subscription.charged events
  res.json({ received: true });
};
