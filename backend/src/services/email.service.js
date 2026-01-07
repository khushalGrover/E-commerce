const nodemailer = require('nodemailer');
const logger = require('../config/logger').createModuleLogger('email-service');

/**
 * EMAIL SERVICE
 * =============
 * 
 * Handles actual email sending using Nodemailer
 * Supports HTML templates and attachments
 */

class EmailService {
  constructor() {
    this.transporter = null;
    this.templates = this.loadTemplates();
  }

  /**
   * Initialize email transporter
   */
  async initialize() {
    try {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT),
        secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
        pool: true, // Use connection pooling
        maxConnections: 5,
        maxMessages: 100,
      });

      // Verify connection
      await this.transporter.verify();
      logger.info('Email service initialized successfully');

      return true;
    } catch (error) {
      logger.error('Failed to initialize email service', {
        error: error.message,
        stack: error.stack,
      });
      throw error;
    }
  }

  /**
   * Send email
   * 
   * @param {object} emailData - Email configuration
   * @returns {Promise<object>} Send result
   */
  async sendEmail(emailData) {
    try {
      const { to, subject, template, payload, attachments } = emailData;

      // Get HTML content from template
      const html = this.renderTemplate(template, payload);

      // Prepare mail options
      const mailOptions = {
        from: process.env.SMTP_FROM,
        to,
        subject,
        html,
        attachments: attachments || [],
      };

      // Send email
      const info = await this.transporter.sendMail(mailOptions);

      logger.info('Email sent successfully', {
        to,
        subject,
        messageId: info.messageId,
      });

      return {
        success: true,
        messageId: info.messageId,
        response: info.response,
      };
    } catch (error) {
      logger.error('Failed to send email', {
        to: emailData.to,
        subject: emailData.subject,
        error: error.message,
        stack: error.stack,
      });

      throw error;
    }
  }

  /**
   * Render email template with payload data
   */
  renderTemplate(templateName, payload) {
    const template = this.templates[templateName];

    if (!template) {
      logger.warn(`Template not found: ${templateName}, using default`);
      return this.templates.default(payload);
    }

    return template(payload);
  }

  /**
   * Load email templates
   * In production, these would be loaded from files or a template engine
   */
  loadTemplates() {
    return {
      // Welcome email template
      welcome: (data) => `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #4CAF50; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; background: #f9f9f9; }
            .button { display: inline-block; padding: 10px 20px; background: #4CAF50; color: white; text-decoration: none; border-radius: 5px; }
            .footer { text-align: center; padding: 20px; font-size: 12px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Welcome to Our Platform! 🎉</h1>
            </div>
            <div class="content">
              <p>Hi ${data.name},</p>
              <p>Thank you for joining us! We're excited to have you on board.</p>
              <p>Your account has been successfully created. You can now access all our features.</p>
              <p style="text-align: center; margin: 30px 0;">
                <a href="${data.loginUrl}" class="button">Get Started</a>
              </p>
              <p>If you have any questions, feel free to reach out to our support team.</p>
              <p>Best regards,<br>The Team</p>
            </div>
            <div class="footer">
              <p>&copy; 2024 Your Company. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,

      // Password reset template
      'password-reset': (data) => `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #f44336; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; background: #f9f9f9; }
            .button { display: inline-block; padding: 10px 20px; background: #f44336; color: white; text-decoration: none; border-radius: 5px; }
            .alert { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; }
            .footer { text-align: center; padding: 20px; font-size: 12px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🔒 Password Reset Request</h1>
            </div>
            <div class="content">
              <p>Hi ${data.name},</p>
              <p>We received a request to reset your password. Click the button below to create a new password:</p>
              <p style="text-align: center; margin: 30px 0;">
                <a href="${data.resetUrl}" class="button">Reset Password</a>
              </p>
              <div class="alert">
                <strong>⚠️ Important:</strong> This link will expire in ${data.expiresIn || '1 hour'}. 
                If you didn't request this, please ignore this email.
              </div>
              <p>For security reasons, this link can only be used once.</p>
              <p>Best regards,<br>The Security Team</p>
            </div>
            <div class="footer">
              <p>&copy; 2024 Your Company. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,

      // Email verification template
      'verify-email': (data) => `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #2196F3; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; background: #f9f9f9; }
            .button { display: inline-block; padding: 10px 20px; background: #2196F3; color: white; text-decoration: none; border-radius: 5px; }
            .code { font-size: 24px; font-weight: bold; text-align: center; padding: 20px; background: white; border: 2px dashed #2196F3; margin: 20px 0; }
            .footer { text-align: center; padding: 20px; font-size: 12px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>📧 Verify Your Email</h1>
            </div>
            <div class="content">
              <p>Hi ${data.name},</p>
              <p>Please verify your email address by clicking the button below:</p>
              <p style="text-align: center; margin: 30px 0;">
                <a href="${data.verifyUrl}" class="button">Verify Email</a>
              </p>
              <p>Or use this verification code:</p>
              <div class="code">${data.code}</div>
              <p>This verification code will expire in ${data.expiresIn || '24 hours'}.</p>
              <p>Best regards,<br>The Team</p>
            </div>
            <div class="footer">
              <p>&copy; 2024 Your Company. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,

      // Login alert template
      'login-alert': (data) => `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #FF9800; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; background: #f9f9f9; }
            .info-box { background: white; padding: 15px; border-left: 4px solid #FF9800; margin: 20px 0; }
            .footer { text-align: center; padding: 20px; font-size: 12px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🔔 New Login Detected</h1>
            </div>
            <div class="content">
              <p>Hi ${data.name},</p>
              <p>We detected a new login to your account:</p>
              <div class="info-box">
                <p><strong>Time:</strong> ${data.loginTime}</p>
                <p><strong>Device:</strong> ${data.device}</p>
                <p><strong>Location:</strong> ${data.location || 'Unknown'}</p>
                <p><strong>IP Address:</strong> ${data.ipAddress}</p>
              </div>
              <p>If this was you, no action is needed. If you don't recognize this activity, please secure your account immediately.</p>
              <p>Best regards,<br>The Security Team</p>
            </div>
            <div class="footer">
              <p>&copy; 2024 Your Company. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,

      // Default template
      default: (data) => `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .content { padding: 20px; background: #f9f9f9; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="content">
              <p>${data.message || 'No content provided'}</p>
            </div>
          </div>
        </body>
        </html>
      `,
    };
  }

  /**
   * Close transporter
   */
  async close() {
    if (this.transporter) {
      this.transporter.close();
      logger.info('Email service closed');
    }
  }
}

module.exports = new EmailService();
