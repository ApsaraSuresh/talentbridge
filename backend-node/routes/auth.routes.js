// backend-node/routes/auth.routes.js
const express  = require('express');
const router   = express.Router();
const ctrl     = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth.middleware');

router.post('/register',        ctrl.register);
router.post('/login',           ctrl.login);
router.post('/refresh',         ctrl.refresh);
router.get ('/me',              protect, ctrl.getMe);
router.post('/forgot-password', ctrl.forgotPassword);
router.post('/reset-password',  ctrl.resetPassword);

module.exports = router;