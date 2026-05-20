// ═══════════════════════════════════════════
// MONGODB SCHEMAS — TalentBridge
// backend-node/models/
// ═══════════════════════════════════════════

// ─── users.model.js ─────────────────────────
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const educationSchema = new mongoose.Schema({
  degree: String,
  specialization: String,
  institution: String,
  cgpa: Number,
  startDate: Date,
  endDate: Date,
});

const experienceSchema = new mongoose.Schema({
  jobRole: String,
  company: String,
  location: String,
  startDate: Date,
  endDate: Date,           // null = "Present"
  isPresent: { type: Boolean, default: false },
  description: String,
});

const certificationSchema = new mongoose.Schema({
  title: String,
  issuer: String,
  issueDate: Date,
  credentialUrl: String,
});

const achievementSchema = new mongoose.Schema({
  title: String,
  description: String,
  date: Date,
  mediaUrl: String,        // optional image
});

const UserSchema = new mongoose.Schema({
  // ─── Auth fields ───
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['seeker', 'recruiter', 'admin'], default: 'seeker' },
  isVerified: { type: Boolean, default: false },
  onboardingComplete: { type: Boolean, default: false },  // NEW: triggers onboarding page

  // ─── Personal details ───
  firstName: String,
  middleName: String,
  lastName: String,
  phone: String,
  country: String,
  state: String,
  city: String,
  profilePhoto: String,    // Cloudinary URL

  // ─── Seeker-specific ───
  resume: String,          // Cloudinary URL (PDF)
  resumeText: String,      // Extracted text (from Flask parser)
  parsedSkills: [String],  // Auto-extracted from resume
  education: [educationSchema],
  experience: [experienceSchema],
  skills: [String],        // User-curated skill list
  certifications: [certificationSchema],
  achievements: [achievementSchema],
  savedJobs: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Job' }],

  // ─── Recruiter-specific (stored separately but same user doc) ───
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company' },

  // ─── Password reset ───
  // We store a SHA-256 HASH of the token (never the plain token)
  passwordResetToken:   { type: String, select: false },
  passwordResetExpires: { type: Date,   select: false },

  // ─── Account status ───
  isActive: { type: Boolean, default: true },

  // ─── Timestamps ───
}, { timestamps: true });

UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

UserSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

// ─── company.model.js ───────────────────────
const CompanySchema = new mongoose.Schema({
  recruiterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  logo: String,                // Cloudinary URL
  industry: String,
  website: String,
  size: String,                // "1-10", "11-50", "51-200", etc.
  description: String,
  headquarters: String,

  // ─── Verification ───
  gstin: String,
  panNumber: String,
  verificationDocs: [String],  // Cloudinary URLs
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  adminNote: String,           // Rejection reason from admin

  // ─── Subscription ───
  plan: { type: String, enum: ['starter', 'pro'], default: 'starter' },
  planExpiresAt: Date,
  razorpaySubscriptionId: String,

}, { timestamps: true });

// ─── job.model.js ───────────────────────────
const JobSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  recruiterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

  title: { type: String, required: true },
  department: String,
  location: String,
  type: { type: String, enum: ['full-time', 'part-time', 'contract', 'internship', 'remote'] },
  experienceMin: Number,       // years
  experienceMax: Number,
  salaryMin: Number,
  salaryMax: String,
  description: String,
  eligibility: String,
  requiredSkills: [String],
  applyLink: String,           // External application URL
  isActive: { type: Boolean, default: true },
  applicantCount: { type: Number, default: 0 },

}, { timestamps: true });

// ─── application.model.js ───────────────────
const ApplicationSchema = new mongoose.Schema({
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
  seekerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  recruiterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

  matchScore: Number,          // 0–100 from Flask AI service
  matchBreakdown: {
    skills: Number,
    experience: Number,
    qualification: Number,
  },

  status: {
    type: String,
    enum: ['pending', 'viewed', 'accepted', 'rejected'],
    default: 'pending',
  },
  recruiterNote: String,
  appliedAt: { type: Date, default: Date.now },

}, { timestamps: true });

// ─── post.model.js (Feed) ───────────────────
const PostSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company' },
  recruiterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  type: { type: String, enum: ['walkin', 'webinar', 'announcement', 'general'] },
  title: String,
  body: String,
  highlight: String,           // Gold callout text
  mediaUrl: String,
  tags: [String],
  likes: { type: Number, default: 0 },
}, { timestamps: true });

// ─── notification.model.js ──────────────────
const NotificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['application_status', 'new_job', 'recruiter_approved', 'subscription'] },
  title: String,
  message: String,
  isRead: { type: Boolean, default: false },
  relatedId: mongoose.Schema.Types.ObjectId,  // job, application, etc.
}, { timestamps: true });

module.exports = {
  User: mongoose.model('User', UserSchema),
  Company: mongoose.model('Company', CompanySchema),
  Job: mongoose.model('Job', JobSchema),
  Application: mongoose.model('Application', ApplicationSchema),
  Post: mongoose.model('Post', PostSchema),
  Notification: mongoose.model('Notification', NotificationSchema),
};