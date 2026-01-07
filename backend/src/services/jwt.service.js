const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const logger = require('../config/logger').createModuleLogger('jwt-service');

/**
 * JWT TOKEN SERVICE
 * =================
 * 
 * Handles JWT token generation and verification
 * - Access tokens (short-lived, 15 minutes)
 * - Refresh tokens (long-lived, 7 days)
 */

class JWTService {
  constructor() {
    this.accessTokenSecret = process.env.JWT_ACCESS_SECRET;
    this.refreshTokenSecret = process.env.JWT_REFRESH_SECRET;
    this.accessTokenExpiry = process.env.JWT_ACCESS_EXPIRY || '15m';
    this.refreshTokenExpiry = process.env.JWT_REFRESH_EXPIRY || '7d';

    if (!this.accessTokenSecret || !this.refreshTokenSecret) {
      throw new Error('JWT secrets not configured');
    }
  }

  /**
   * Generate access token (short-lived)
   */
  generateAccessToken(payload) {
    try {
      const token = jwt.sign(
        {
          userId: payload.userId,
          email: payload.email,
          role: payload.role,
          type: 'access',
        },
        this.accessTokenSecret,
        {
          expiresIn: this.accessTokenExpiry,
          issuer: 'auth-system',
          audience: 'api',
        }
      );

      return token;
    } catch (error) {
      logger.error('Failed to generate access token', {
        error: error.message,
        userId: payload.userId,
      });
      throw new Error('Token generation failed');
    }
  }

  /**
   * Generate refresh token (long-lived)
   */
  generateRefreshToken(payload) {
    try {
      // Generate random token string
      const tokenString = crypto.randomBytes(40).toString('hex');

      // Sign token
      const token = jwt.sign(
        {
          userId: payload.userId,
          tokenString, // Include random string for additional security
          type: 'refresh',
        },
        this.refreshTokenSecret,
        {
          expiresIn: this.refreshTokenExpiry,
          issuer: 'auth-system',
          audience: 'api',
        }
      );

      return token;
    } catch (error) {
      logger.error('Failed to generate refresh token', {
        error: error.message,
        userId: payload.userId,
      });
      throw new Error('Token generation failed');
    }
  }

  /**
   * Generate token pair (access + refresh)
   */
  generateTokenPair(payload) {
    const accessToken = this.generateAccessToken(payload);
    const refreshToken = this.generateRefreshToken(payload);

    return {
      accessToken,
      refreshToken,
      expiresIn: this.getExpirySeconds(this.accessTokenExpiry),
    };
  }

  /**
   * Verify access token
   */
  verifyAccessToken(token) {
    try {
      const decoded = jwt.verify(token, this.accessTokenSecret, {
        issuer: 'auth-system',
        audience: 'api',
      });

      if (decoded.type !== 'access') {
        throw new Error('Invalid token type');
      }

      return decoded;
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw new Error('Access token expired');
      }
      if (error.name === 'JsonWebTokenError') {
        throw new Error('Invalid access token');
      }
      throw error;
    }
  }

  /**
   * Verify refresh token
   */
  verifyRefreshToken(token) {
    try {
      const decoded = jwt.verify(token, this.refreshTokenSecret, {
        issuer: 'auth-system',
        audience: 'api',
      });

      if (decoded.type !== 'refresh') {
        throw new Error('Invalid token type');
      }

      return decoded;
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw new Error('Refresh token expired');
      }
      if (error.name === 'JsonWebTokenError') {
        throw new Error('Invalid refresh token');
      }
      throw error;
    }
  }

  /**
   * Decode token without verification (for debugging)
   */
  decodeToken(token) {
    try {
      return jwt.decode(token, { complete: true });
    } catch (error) {
      return null;
    }
  }

  /**
   * Get token expiry in seconds
   */
  getExpirySeconds(expiry) {
    const units = {
      s: 1,
      m: 60,
      h: 3600,
      d: 86400,
    };

    const match = expiry.match(/^(\d+)([smhd])$/);
    if (!match) return 900; // Default 15 minutes

    const [, value, unit] = match;
    return parseInt(value) * units[unit];
  }

  /**
   * Calculate token expiry date
   */
  getExpiryDate(expiry) {
    const seconds = this.getExpirySeconds(expiry);
    return new Date(Date.now() + seconds * 1000);
  }

  /**
   * Generate verification token for email verification
   */
  generateVerificationToken() {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Generate password reset token
   */
  generateResetToken() {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Hash token for storage
   */
  hashToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
  }
}

module.exports = new JWTService();
