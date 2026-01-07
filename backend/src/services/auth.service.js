const User = require('../models/user.model');
const jwtService = require('./jwt.service');
const queueProducer = require('../queues/producer');
const logger = require('../config/logger').createModuleLogger('auth-service');

/**
 * AUTHENTICATION SERVICE
 * ======================
 * 
 * Handles all authentication operations with queue integration
 * - Register: Sends welcome email via queue (NORMAL priority)
 * - Login: Optional login alert via notification queue
 * - Forgot Password: Sends reset email via queue (HIGH priority)
 * - Reset Password: Sends confirmation email
 */

class AuthService {
  /**
   * Register new user
   */
  async register(userData) {
    try {
      const { name, email, password } = userData;

      // Check if user already exists
      const existingUser = await User.findByEmail(email);
      if (existingUser) {
        throw new Error('Email already registered');
      }

      // Create user
      const user = await User.create({
        name,
        email,
        password,
      });

      logger.info('User registered successfully', {
        userId: user._id,
        email: user.email,
      });

      // Generate email verification token
      const verificationToken = jwtService.generateVerificationToken();
      const hashedToken = jwtService.hashToken(verificationToken);
      
      user.emailVerificationToken = hashedToken;
      user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
      await user.save();

      // Send welcome email via queue (NORMAL priority)
      const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}`;
      
      await queueProducer.publishEmail('normal', {
        to: user.email,
        subject: 'Welcome! Please verify your email',
        template: 'welcome',
        payload: {
          name: user.name,
          loginUrl: `${process.env.FRONTEND_URL}/login`,
        },
      });

      // Also send verification email (HIGH priority)
      await queueProducer.publishEmail('high', {
        to: user.email,
        subject: 'Verify your email address',
        template: 'verify-email',
        payload: {
          name: user.name,
          verifyUrl: verificationUrl,
          code: verificationToken.substring(0, 6).toUpperCase(),
          expiresIn: '24 hours',
        },
      });

      logger.info('Welcome and verification emails queued', {
        userId: user._id,
        email: user.email,
      });

      // Generate tokens
      const tokens = jwtService.generateTokenPair({
        userId: user._id,
        email: user.email,
        role: user.role,
      });

      // Save refresh token
      const refreshExpiry = jwtService.getExpiryDate(process.env.JWT_REFRESH_EXPIRY);
      await user.addRefreshToken(tokens.refreshToken, refreshExpiry);

      return {
        user: user.toJSON(),
        tokens,
        message: 'Registration successful. Please check your email to verify your account.',
      };
    } catch (error) {
      logger.error('Registration failed', {
        email: userData.email,
        error: error.message,
      });
      throw error;
    }
  }

  /**
   * Login user
   */
  async login(credentials, deviceInfo = null) {
    try {
      const { email, password } = credentials;

      // Find user with password field
      const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
      
      if (!user) {
        throw new Error('Invalid email or password');
      }

      // Check if account is locked
      if (user.isLocked) {
        const lockTime = Math.ceil((user.lockUntil - Date.now()) / 1000 / 60);
        throw new Error(`Account locked. Try again in ${lockTime} minutes.`);
      }

      // Check if account is active
      if (!user.isActive) {
        throw new Error('Account is deactivated. Please contact support.');
      }

      // Verify password
      const isPasswordValid = await user.comparePassword(password);
      
      if (!isPasswordValid) {
        // Increment login attempts
        await user.incrementLoginAttempts();
        throw new Error('Invalid email or password');
      }

      // Reset login attempts on successful login
      await user.resetLoginAttempts();

      // Update last login
      user.lastLogin = new Date();
      await user.save();

      logger.info('User logged in successfully', {
        userId: user._id,
        email: user.email,
      });

      // Generate tokens
      const tokens = jwtService.generateTokenPair({
        userId: user._id,
        email: user.email,
        role: user.role,
      });

      // Save refresh token
      const refreshExpiry = jwtService.getExpiryDate(process.env.JWT_REFRESH_EXPIRY);
      await user.addRefreshToken(tokens.refreshToken, refreshExpiry, deviceInfo);

     
      // Optional: Send login alert email (LOW priority)
      await queueProducer.publishEmail('low', {
        to: user.email,
        subject: 'New login to your account',
        template: 'login-alert',
        payload: {
          name: user.name,
          loginTime: new Date().toLocaleString(),
          device: deviceInfo || 'Unknown device',
          ipAddress: 'Hidden for privacy',
          location: 'Unknown',
        },
      });

      return {
        user: user.toJSON(),
        tokens,
        message: 'Login successful',
      };
    } catch (error) {
      logger.error('Login failed', {
        email: credentials.email,
        error: error.message,
      });
      throw error;
    }
  }

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken) {
    try {
      // Verify refresh token
      const decoded = jwtService.verifyRefreshToken(refreshToken);

      // Find user and check if refresh token exists
      const user = await User.findById(decoded.userId);
      
      if (!user) {
        throw new Error('User not found');
      }

      if (!user.isActive) {
        throw new Error('Account is deactivated');
      }

      // Check if refresh token exists in user's tokens
      const tokenExists = user.refreshTokens.some((rt) => rt.token === refreshToken);
      
      if (!tokenExists) {
        throw new Error('Invalid refresh token');
      }

      // Clean expired tokens
      await user.cleanExpiredTokens();

      // Generate new token pair
      const tokens = jwtService.generateTokenPair({
        userId: user._id,
        email: user.email,
        role: user.role,
      });

      // Replace old refresh token with new one
      await user.removeRefreshToken(refreshToken);
      const refreshExpiry = jwtService.getExpiryDate(process.env.JWT_REFRESH_EXPIRY);
      await user.addRefreshToken(tokens.refreshToken, refreshExpiry);

      logger.info('Token refreshed successfully', {
        userId: user._id,
      });

      return {
        tokens,
        message: 'Token refreshed successfully',
      };
    } catch (error) {
      logger.error('Token refresh failed', {
        error: error.message,
      });
      throw error;
    }
  }

  /**
   * Logout user
   */
  async logout(userId, refreshToken) {
    try {
      const user = await User.findById(userId);
      
      if (!user) {
        throw new Error('User not found');
      }

      // Remove refresh token
      await user.removeRefreshToken(refreshToken);

      logger.info('User logged out successfully', {
        userId: user._id,
      });

      return {
        message: 'Logout successful',
      };
    } catch (error) {
      logger.error('Logout failed', {
        userId,
        error: error.message,
      });
      throw error;
    }
  }

  /**
   * Forgot password - send reset email
   */
  async forgotPassword(email) {
    try {
      const user = await User.findByEmail(email);
      
      if (!user) {
        // Don't reveal if email exists
        return {
          message: 'If your email is registered, you will receive a password reset link.',
        };
      }

      // Generate reset token
      const resetToken = jwtService.generateResetToken();
      const hashedToken = jwtService.hashToken(resetToken);

      user.passwordResetToken = hashedToken;
      user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
      await user.save();

      // Send password reset email via queue (HIGH priority)
      const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
      
      await queueProducer.publishEmail('high', {
        to: user.email,
        subject: 'Password Reset Request',
        template: 'password-reset',
        payload: {
          name: user.name,
          resetUrl,
          expiresIn: '1 hour',
        },
      });

      logger.info('Password reset email queued', {
        userId: user._id,
        email: user.email,
      });

      return {
        message: 'If your email is registered, you will receive a password reset link.',
      };
    } catch (error) {
      logger.error('Forgot password failed', {
        email,
        error: error.message,
      });
      throw error;
    }
  }

  /**
   * Reset password
   */
  async resetPassword(token, newPassword) {
    try {
      const hashedToken = jwtService.hashToken(token);

      // Find user with valid reset token
      const user = await User.findOne({
        passwordResetToken: hashedToken,
        passwordResetExpires: { $gt: Date.now() },
      }).select('+passwordResetToken +passwordResetExpires');

      if (!user) {
        throw new Error('Invalid or expired reset token');
      }

      // Update password
      user.password = newPassword;
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      
      // Clear all refresh tokens (force re-login)
      user.refreshTokens = [];
      
      await user.save();

      logger.info('Password reset successfully', {
        userId: user._id,
      });

      // Send confirmation email (NORMAL priority)
      await queueProducer.publishEmail('normal', {
        to: user.email,
        subject: 'Password Changed Successfully',
        template: 'default',
        payload: {
          message: `Hi ${user.name},<br><br>Your password has been changed successfully. If you didn't make this change, please contact support immediately.`,
        },
      });

      return {
        message: 'Password reset successful. Please login with your new password.',
      };
    } catch (error) {
      logger.error('Password reset failed', {
        error: error.message,
      });
      throw error;
    }
  }

  /**
   * Verify email
   */
  async verifyEmail(token) {
    try {
      const hashedToken = jwtService.hashToken(token);

      const user = await User.findOne({
        emailVerificationToken: hashedToken,
        emailVerificationExpires: { $gt: Date.now() },
      }).select('+emailVerificationToken +emailVerificationExpires');

      if (!user) {
        throw new Error('Invalid or expired verification token');
      }

      user.isEmailVerified = true;
      user.emailVerificationToken = undefined;
      user.emailVerificationExpires = undefined;
      await user.save();

      logger.info('Email verified successfully', {
        userId: user._id,
      });

      return {
        message: 'Email verified successfully',
      };
    } catch (error) {
      logger.error('Email verification failed', {
        error: error.message,
      });
      throw error;
    }
  }
}

module.exports = new AuthService();
