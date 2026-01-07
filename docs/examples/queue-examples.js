/** 
 * Examples of how to use the queue system
 */

const queueProducer = require('./queues/producer');

/**
 * Example 1: HIGH Priority Email (Password Reset)
 */
async function sendPasswordResetEmail() {
  await queueProducer.publishEmail('high', {
    to: 'user@example.com',
    subject: 'Password Reset Request',
    template: 'password-reset',
    payload: {
      name: 'John Doe',
      resetUrl: 'https://example.com/reset-password?token=abc123',
      expiresIn: '1 hour',
    },
  });
}

/**
 * Example 2: NORMAL Priority Email (Welcome)
 */
async function sendWelcomeEmail() {
  await queueProducer.publishEmail('normal', {
    to: 'newuser@example.com',
    subject: 'Welcome to Our Platform!',
    template: 'welcome',
    payload: {
      name: 'Jane Smith',
      loginUrl: 'https://example.com/login',
    },
  });
}

/**
 * Example 3: LOW Priority Email (Marketing)
 */
async function sendMarketingEmail() {
  await queueProducer.publishEmail('low', {
    to: 'subscriber@example.com',
    subject: 'Special Offer Just for You!',
    template: 'default',
    payload: {
      message: 'Check out our latest deals and offers...',
    },
  });
}

// ============================================
// SMS QUEUE EXAMPLES
// ============================================

/**
 * Example 4: HIGH Priority SMS (OTP)
 */
async function sendOTPSMS() {
  await queueProducer.publishSMS('high', {
    to: '+1234567890',
    message: 'Your OTP code is: 123456. Valid for 5 minutes.',
    type: 'otp',
  });
}

/**
 * Example 5: NORMAL Priority SMS (Notification)
 */
async function sendNotificationSMS() {
  await queueProducer.publishSMS('normal', {
    to: '+1234567890',
    message: 'Your order #12345 has been shipped!',
    type: 'notification',
  });
}

// ============================================
// NOTIFICATION QUEUE EXAMPLES
// ============================================

/**
 * Example 6: NORMAL Priority In-App Notification
 */
async function sendInAppNotification() {
  await queueProducer.publishNotification('normal', {
    userId: '507f1f77bcf86cd799439011',
    title: 'New Message',
    message: 'You have received a new message from John',
    type: 'in-app',
    data: {
      messageId: '123',
      from: 'John Doe',
    },
  });
}

/**
 * Example 7: HIGH Priority Push Notification
 */
async function sendPushNotification() {
  await queueProducer.publishNotification('high', {
    userId: '507f1f77bcf86cd799439011',
    title: 'Security Alert',
    message: 'New login detected from unknown device',
    type: 'push',
    data: {
      alertType: 'security',
      timestamp: new Date().toISOString(),
    },
  });
}

// ============================================
// BATCH OPERATIONS
// ============================================

/**
 * Example 8: Send Multiple Emails
 */
async function sendBatchEmails() {
  const messages = [
    {
      queueType: 'email',
      priority: 'normal',
      payload: {
        to: 'user1@example.com',
        subject: 'Welcome!',
        template: 'welcome',
        payload: { name: 'User 1', loginUrl: 'https://example.com/login' },
      },
    },
    {
      queueType: 'email',
      priority: 'normal',
      payload: {
        to: 'user2@example.com',
        subject: 'Welcome!',
        template: 'welcome',
        payload: { name: 'User 2', loginUrl: 'https://example.com/login' },
      },
    },
  ];

  const results = await queueProducer.publishBatch(messages);
  console.log('Batch results:', results);
}

// ============================================
// SCHEDULED MESSAGES
// ============================================

/**
 * Example 9: Schedule Email for Future Delivery
 */
async function scheduleEmail() {
  // Send email 1 hour from now
  const deliveryTime = new Date(Date.now() + 60 * 60 * 1000);

  await queueProducer.scheduleMessage(
    'email',
    'normal',
    {
      to: 'user@example.com',
      subject: 'Reminder: Meeting Tomorrow',
      template: 'default',
      payload: {
        message: 'This is a reminder about your meeting tomorrow...',
      },
    },
    deliveryTime
  );
}

// ============================================
// GENERIC PUBLISH
// ============================================

/**
 * Example 10: Using Generic Publish Method
 */
async function genericPublish() {
  await queueProducer.publish(
    'email', // queueType
    'high', // priority
    {
      // payload
      to: 'urgent@example.com',
      subject: 'URGENT: Action Required',
      template: 'default',
      payload: { message: 'Please take immediate action...' },
    },
    {
      // options
      source: 'admin-panel',
      correlationId: 'req-123',
      metadata: {
        adminId: 'admin-456',
        reason: 'manual-trigger',
      },
    }
  );
}

// ============================================
// EXPORTS FOR TESTING
// ============================================

module.exports = {
  sendPasswordResetEmail,
  sendWelcomeEmail,
  sendMarketingEmail,
  sendOTPSMS,
  sendNotificationSMS,
  sendInAppNotification,
  sendPushNotification,
  sendBatchEmails,
  scheduleEmail,
  genericPublish,
};
