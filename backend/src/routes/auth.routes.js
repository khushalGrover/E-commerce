const express = require('express');
const router = express.Router();
const authService = require('../services/auth.service');
const { validate } = require('../middleware/validation.middleware');
const { authenticate } = require('../middleware/auth.middleware');
const { asyncHandler } = require('../middleware/error.middleware');
const { authLimiter, passwordResetLimiter } = require('../middleware/rateLimit.middleware');

/**
 * AUTHENTICATION ROUTES
 * =====================
 * 
 * All authentication endpoints with queue integration
 */

/**
 * @route   POST /api/auth/register
 * @desc    Register new user
 * @access  Public
 * @queue   Sends welcome email (NORMAL) + verification email (HIGH)
 */
router.post(
  '/register',
  validate('register'),
  asyncHandler(async (req, res) => {
    const result = await authService.register(req.body);

    res.status(201).json({
      success: true,
      data: result,
    });
  })
);

/**
 * @route   POST /api/auth/login
 * @desc    Login user
 * @access  Public
 * @queue   Sends login alert notification + email (optional)
 */
router.post(
  '/login',
  authLimiter,
  validate('login'),
  asyncHandler(async (req, res) => {
    const deviceInfo = req.headers['user-agent'] || 'Unknown device';
    const result = await authService.login(req.body, deviceInfo);

    res.json({
      success: true,
      data: result,
    });
  })
);

/**
 * @route   POST /api/auth/refresh
 * @desc    Refresh access token
 * @access  Public
 */
router.post(
  '/refresh',
  validate('refreshToken'),
  asyncHandler(async (req, res) => {
    const result = await authService.refreshToken(req.body.refreshToken);

    res.json({
      success: true,
      data: result,
    });
  })
);

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user
 * @access  Private
 */
router.post(
  '/logout',
  authenticate,
  validate('refreshToken'),
  asyncHandler(async (req, res) => {
    const result = await authService.logout(req.userId, req.body.refreshToken);

    res.json({
      success: true,
      data: result,
    });
  })
);

/**
 * @route   POST /api/auth/forgot-password
 * @desc    Request password reset
 * @access  Public
 * @queue   Sends password reset email (HIGH priority)
 */
router.post(
  '/forgot-password',
  passwordResetLimiter,
  validate('forgotPassword'),
  asyncHandler(async (req, res) => {
    const result = await authService.forgotPassword(req.body.email);

    res.json({
      success: true,
      data: result,
    });
  })
);

/**
 * @route   POST /api/auth/reset-password
 * @desc    Reset password with token
 * @access  Public
 * @queue   Sends confirmation email (NORMAL priority)
 */
router.post(
  '/reset-password',
  validate('resetPassword'),
  asyncHandler(async (req, res) => {
    const result = await authService.resetPassword(req.body.token, req.body.password);

    res.json({
      success: true,
      data: result,
    });
  })
);

/**
 * @route   POST /api/auth/verify-email
 * @desc    Verify email address
 * @access  Public
 */
router.post(
  '/verify-email',
  validate('verifyEmail'),
  asyncHandler(async (req, res) => {
    const result = await authService.verifyEmail(req.body.token);

    res.json({
      success: true,
      data: result,
    });
  })
);

/**
 * @route   GET /api/auth/me
 * @desc    Get current user
 * @access  Private
 */
router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: {
        user: req.user.toJSON(),
      },
    });
  })
);

module.exports = router;
