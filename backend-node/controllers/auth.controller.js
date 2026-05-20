// backend-node/controllers/auth.controller.js
const jwt    = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const { User } = require('../models/schemas');

// ─── Token helpers ──────────────────────────────────────────────────────────
const signToken    = (id) => jwt.sign({ id }, process.env.JWT_SECRET,         { expiresIn: '15m' });
const signRefresh  = (id) => jwt.sign({ id }, process.env.JWT_REFRESH_SECRET, { expiresIn: '30d' });

// ─── Reusable mailer ────────────────────────────────────────────────────────
const createTransport = () =>
  nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });

// ════════════════════════════════════════════════════════════════════════════
// REGISTER
// POST /api/auth/register
// Body: { email, password, role? }
// ════════════════════════════════════════════════════════════════════════════
exports.register = async (req, res, next) => {
  try {
    const { email, password, role } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Email and password required' });

    const exists = await User.findOne({ email });
    if (exists)
      return res.status(400).json({ success: false, message: 'Email already registered' });

    const newUser = await User.create({ email, password, role: role || 'seeker' });
    const token        = signToken(newUser._id);
    const refreshToken = signRefresh(newUser._id);

    // Return full user doc (minus sensitive fields)
    const fullUser = await User.findById(newUser._id)
      .select('-password -passwordResetToken -passwordResetExpires');

    res.status(201).json({
      success: true,
      token,
      refreshToken,
      user: fullUser,
    });
  } catch (err) { next(err); }
};

// ════════════════════════════════════════════════════════════════════════════
// LOGIN
// POST /api/auth/login
// Body: { email, password }
// ════════════════════════════════════════════════════════════════════════════
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    // Select password for comparison but exclude reset tokens
    const userWithPass = await User.findOne({ email }).select('+password -passwordResetToken -passwordResetExpires');

    if (!userWithPass || !(await userWithPass.comparePassword(password)))
      return res.status(401).json({ success: false, message: 'Invalid email or password' });

    if (userWithPass.isActive === false)
      return res.status(403).json({ success: false, message: 'Account suspended. Contact support.' });

    const token        = signToken(userWithPass._id);
    const refreshToken = signRefresh(userWithPass._id);

    // Fetch full user doc WITHOUT password for the response
    // so the frontend auth context has ALL profile fields (skills, education, etc.)
    const fullUser = await User.findById(userWithPass._id)
      .select('-password -passwordResetToken -passwordResetExpires');

    res.json({
      success: true,
      token,
      refreshToken,
      user: fullUser,
    });
  } catch (err) { next(err); }
};

// ════════════════════════════════════════════════════════════════════════════
// REFRESH TOKEN
// POST /api/auth/refresh
// Body: { refreshToken }
// ════════════════════════════════════════════════════════════════════════════
exports.refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken)
      return res.status(400).json({ success: false, message: 'Refresh token required' });

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const token   = signToken(decoded.id);
    res.json({ success: true, token });
  } catch {
    res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
  }
};

// ════════════════════════════════════════════════════════════════════════════
// GET ME
// GET /api/auth/me  (protected)
// ════════════════════════════════════════════════════════════════════════════
exports.getMe = async (req, res) => {
  res.json({ success: true, user: req.user });
};

// ════════════════════════════════════════════════════════════════════════════
// FORGOT PASSWORD
// POST /api/auth/forgot-password
// Body: { email }
//
// Flow:
//   1. Find user by email
//   2. Generate a secure random 32-byte hex token
//   3. Hash it with SHA-256 and store the HASH on the user document
//      (we never store the plain token — same principle as password hashing)
//   4. Store an expiry (10 minutes from now)
//   5. Email the PLAIN token in a reset link to the user
//   6. Respond with a generic success message regardless of whether
//      the email exists — prevents user enumeration attacks
// ════════════════════════════════════════════════════════════════════════════
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email)
      return res.status(400).json({ success: false, message: 'Email is required' });

    const user = await User.findOne({ email });

    // Always respond the same way — don't reveal whether the email exists
    if (!user) {
      return res.json({
        success: true,
        message: 'If that email is registered, a reset link has been sent.',
      });
    }

    // Generate plain token (sent in email) and its SHA-256 hash (stored in DB)
    const plainToken  = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(plainToken).digest('hex');

    // Store hash + expiry on user document
    user.passwordResetToken   = hashedToken;
    user.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
    await user.save({ validateBeforeSave: false });

    // Build reset URL — frontend /reset-password?token=<plainToken>
    const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:3000'}/reset-password?token=${plainToken}`;

    // Send email
    try {
      const transporter = createTransport();
      await transporter.sendMail({
        from: `"TalentBridge" <${process.env.SMTP_USER}>`,
        to: user.email,
        subject: '🔑 Reset your TalentBridge password',
        html: `
          <div style="font-family:'DM Sans',Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;background:#F7F9FC;border-radius:12px;">
            <div style="text-align:center;margin-bottom:24px;">
              <span style="font-size:28px;font-weight:800;color:#0A2540;">TalentBridge<span style="color:#00C896;">.</span></span>
            </div>
            <div style="background:#fff;border-radius:10px;padding:32px;border:1px solid #E2E8F0;">
              <h2 style="margin:0 0 12px;color:#0A2540;font-size:20px;">Reset your password</h2>
              <p style="color:#4A5568;font-size:14px;line-height:1.7;margin:0 0 24px;">
                We received a request to reset the password for your TalentBridge account.
                Click the button below to choose a new password. This link expires in <strong>10 minutes</strong>.
              </p>
              <a href="${resetUrl}"
                 style="display:inline-block;background:#00C896;color:#fff;padding:13px 28px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px;margin-bottom:24px;">
                Reset password
              </a>
              <p style="color:#718096;font-size:13px;margin:0;">
                If you didn't request this, you can safely ignore this email. Your password won't change.
              </p>
              <hr style="border:none;border-top:1px solid #E2E8F0;margin:20px 0;">
              <p style="color:#A0AEC0;font-size:12px;margin:0;">
                Or copy this link into your browser:<br>
                <span style="color:#0A2540;word-break:break-all;">${resetUrl}</span>
              </p>
            </div>
          </div>
        `,
      });
    } catch (mailErr) {
      // Roll back the token if email fails so user can try again
      user.passwordResetToken   = undefined;
      user.passwordResetExpires = undefined;
      await user.save({ validateBeforeSave: false });
      console.error('Email send failed:', mailErr.message);
      return next(new Error('Failed to send reset email. Please try again later.'));
    }

    res.json({
      success: true,
      message: 'If that email is registered, a reset link has been sent.',
    });
  } catch (err) { next(err); }
};

// ════════════════════════════════════════════════════════════════════════════
// RESET PASSWORD
// POST /api/auth/reset-password
// Body: { token, newPassword }
//
// Flow:
//   1. Hash the incoming plain token with SHA-256
//   2. Find a user where passwordResetToken === hash AND expiry > now
//   3. Validate new password length
//   4. Update password (pre-save hook hashes it automatically)
//   5. Clear the reset token fields
//   6. Issue a fresh JWT pair so the user is immediately logged in
// ════════════════════════════════════════════════════════════════════════════
exports.resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword)
      return res.status(400).json({ success: false, message: 'Token and new password are required' });

    if (newPassword.length < 8)
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });

    // Hash the plain token to compare with stored hash
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    // Find user — token must match AND not be expired
    const user = await User.findOne({
      passwordResetToken:   hashedToken,
      passwordResetExpires: { $gt: Date.now() },
    });

    if (!user)
      return res.status(400).json({
        success: false,
        message: 'Reset link is invalid or has expired. Please request a new one.',
      });

    // Update password (UserSchema.pre('save') will bcrypt it)
    user.password             = newPassword;
    user.passwordResetToken   = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    // Send confirmation email (non-blocking — don't fail the response if it errors)
    try {
      const transporter = createTransport();
      await transporter.sendMail({
        from: `"TalentBridge" <${process.env.SMTP_USER}>`,
        to: user.email,
        subject: '✅ Your TalentBridge password was changed',
        html: `
          <div style="font-family:'DM Sans',Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;background:#F7F9FC;border-radius:12px;">
            <div style="text-align:center;margin-bottom:24px;">
              <span style="font-size:28px;font-weight:800;color:#0A2540;">TalentBridge<span style="color:#00C896;">.</span></span>
            </div>
            <div style="background:#fff;border-radius:10px;padding:32px;border:1px solid #E2E8F0;">
              <h2 style="margin:0 0 12px;color:#0A2540;font-size:20px;">Password changed</h2>
              <p style="color:#4A5568;font-size:14px;line-height:1.7;margin:0;">
                Your TalentBridge password was successfully reset on
                <strong>${new Date().toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short' })}</strong>.
                If you did not make this change, please contact us immediately at
                <a href="mailto:support@talentbridge.in" style="color:#00C896;">support@talentbridge.in</a>.
              </p>
            </div>
          </div>
        `,
      });
    } catch (mailErr) {
      console.error('Confirmation email failed (non-fatal):', mailErr.message);
    }

    // Log the user in immediately with fresh tokens
    const accessToken  = signToken(user._id);
    const refreshToken = signRefresh(user._id);

    res.json({
      success: true,
      message: 'Password reset successful.',
      token: accessToken,
      refreshToken,
      user: {
        _id: user._id,
        email: user.email,
        role: user.role,
        firstName: user.firstName,
        lastName: user.lastName,
        profilePhoto: user.profilePhoto,
        onboardingComplete: user.onboardingComplete,
      },
    });
  } catch (err) { next(err); }
};


