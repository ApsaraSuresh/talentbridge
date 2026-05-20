// backend-node/middleware/upload.middleware.js
//
// Fix: multer-storage-cloudinary v4 requires:
//   1. `new CloudinaryStorage(...)` — must use the `new` keyword
//   2. The cloudinary instance passed must already be configured (.config() called)
//   3. `params` must be an object (or async function) — not a plain function

const multer              = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary          = require('../utils/cloudinary'); // configured v2 instance

// ─── Storage engine ─────────────────────────────────────────────────────────
// `params` receives (req, file) and returns Cloudinary upload options.
// PDFs go in as raw resources; images get auto-resized to max 800 px wide.
const storage = new CloudinaryStorage({
  cloudinary,                          // must pass the configured instance
  params: async (req, file) => {
    const isPdf = file.mimetype === 'application/pdf';
    return {
      folder:        isPdf ? 'talentbridge/resumes' : 'talentbridge/uploads',
      resource_type: isPdf ? 'raw'   : 'image',
      allowed_formats: isPdf
        ? ['pdf']
        : ['jpg', 'jpeg', 'png', 'webp'],
      // Resize images on upload — no point storing a 5 MB selfie
      transformation: isPdf ? undefined : [{ width: 800, crop: 'limit' }],
    };
  },
});

// ─── Multer instance ─────────────────────────────────────────────────────────
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB hard cap
  fileFilter: (req, file, cb) => {
    const allowed = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp',
    ];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type "${file.mimetype}" not allowed. Upload a PDF or JPG/PNG/WEBP image.`));
    }
  },
});

// ─── Exported helpers ────────────────────────────────────────────────────────
// Usage in a route:
//   router.post('/upload/photo', uploadSingle('file'), controller.uploadPhoto);

exports.uploadSingle = (fieldName) => upload.single(fieldName);
exports.uploadFields = (fields)    => upload.fields(fields);   // e.g. [{name:'resume'},{name:'photo'}]

// ─── Multer error handler middleware ─────────────────────────────────────────
// Mount AFTER any route that uses uploadSingle/uploadFields to catch
// MulterError (file too large, wrong type, etc.) with a clean JSON response.
//
// Usage in server.js:
//   app.use(require('./middleware/upload.middleware').handleUploadError);
//
exports.handleUploadError = (err, req, res, next) => {
  if (err && err.name === 'MulterError') {
    const messages = {
      LIMIT_FILE_SIZE:  'File is too large. Maximum size is 5 MB.',
      LIMIT_FILE_COUNT: 'Too many files uploaded at once.',
      LIMIT_UNEXPECTED_FILE: 'Unexpected file field name.',
    };
    return res.status(400).json({
      success: false,
      message: messages[err.code] || `Upload error: ${err.message}`,
    });
  }
  if (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
  next();
};