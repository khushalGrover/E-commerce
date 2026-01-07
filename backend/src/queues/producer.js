const queueConnection = require('./connection');
const logger = require('../config/logger').createModuleLogger('queue-producer');
const { v4: uuidv4 } = require('uuid');

/**
 * GENERIC QUEUE PRODUCER
 * ======================
 * 
 * This producer is completely reusable and extensible.
 * It works for ANY queue type: email, sms, notification, or future additions.
 * 
 * Usage Examples:
 * 
 * 1. Email (high priority):
 *    queueProducer.publish('email', 'high', { to: 'user@example.com', subject: 'Reset Password' })
 * 
 * 2. SMS (high priority):
 *    queueProducer.publish('sms', 'high', { to: '+1234567890', message: 'Your OTP is 123456' })
 * 
 * 3. Notification (normal priority):
 *    queueProducer.publish('notification', 'normal', { userId: '123', title: 'New Message' })
 * 
 * Features:
 * - Priority support (high, normal, low)
 * - Delay support (schedule messages)
 * - Retry configuration
 * - Idempotency (message IDs)
 * - Metadata tracking
 */

class QueueProducer {
  constructor() {
    this.QUEUE_TYPES = queueConnection.QUEUE_TYPES;
    this.PRIORITIES = queueConnection.PRIORITIES;
  }

  /**
   * Main publish method - works for all queue types
   * 
   * @param {string} queueType - Type of queue (email, sms, notification)
   * @param {string} priority - Priority level (high, normal, low)
   * @param {object} payload - Message payload (structure depends on queue type)
   * @param {object} options - Additional options
   * @returns {Promise<boolean>} Success status
   */
  
  async publish(queueType, priority, payload, options = {}) {
    try {
      // Validate queue type
      if (!Object.values(this.QUEUE_TYPES).includes(queueType)) {
        throw new Error(`Invalid queue type: ${queueType}. Valid types: ${Object.values(this.QUEUE_TYPES).join(', ')}`);
      }

      // Validate priority
      if (!Object.values(this.PRIORITIES).includes(priority)) {
        throw new Error(`Invalid priority: ${priority}. Valid priorities: ${Object.values(this.PRIORITIES).join(', ')}`);
      }

      // Generate unique message ID for idempotency
      const messageId = options.messageId || uuidv4();

      // Prepare message with metadata
      const message = {
        id: messageId,
        type: queueType,
        priority,
        payload,
        metadata: {
          createdAt: new Date().toISOString(),
          retryCount: 0,
          source: options.source || 'api',
          correlationId: options.correlationId || uuidv4(),
          ...options.metadata,
        },
      };

      // Prepare publish options
      const publishOptions = {
        persistent: true,
        messageId,
        correlationId: message.metadata.correlationId,
        timestamp: Date.now(),
      };

      // Add delay if specified (for scheduled messages)
      if (options.delay) {
        publishOptions.headers = {
          'x-delay': options.delay,
        };
      }

      // Publish to queue
      const published = await queueConnection.publish(
        queueType,
        priority,
        message,
        publishOptions
      );

      if (published) {
        logger.info('Message published successfully', {
          queueType,
          priority,
          messageId,
          routingKey: `${queueType}.${priority}`,
        });
      }

      return published;
    } catch (error) {
      logger.error('Failed to publish message', {
        queueType,
        priority,
        error: error.message,
        stack: error.stack,
      });
      throw error;
    }
  }

  /**
   * Convenience method for email queue
   */
  async publishEmail(priority, emailData, options = {}) {
    return this.publish(this.QUEUE_TYPES.EMAIL, priority, emailData, {
      source: 'email-service',
      ...options,
    });
  }

  /**
   * Convenience method for SMS queue
   */
  async publishSMS(priority, smsData, options = {}) {
    return this.publish(this.QUEUE_TYPES.SMS, priority, smsData, {
      source: 'sms-service',
      ...options,
    });
  }

  /**
   * Convenience method for notification queue
   */
  async publishNotification(priority, notificationData, options = {}) {
    return this.publish(this.QUEUE_TYPES.NOTIFICATION, priority, notificationData, {
      source: 'notification-service',
      ...options,
    });
  }

  /**
   * Batch publish - for sending multiple messages at once
   */
  async publishBatch(messages) {
    const results = [];
    
    for (const msg of messages) {
      try {
        const result = await this.publish(
          msg.queueType,
          msg.priority,
          msg.payload,
          msg.options
        );
        results.push({ success: true, messageId: msg.options?.messageId });
      } catch (error) {
        results.push({ 
          success: false, 
          error: error.message,
          messageId: msg.options?.messageId 
        });
      }
    }

    return results;
  }

  /**
   * Schedule message for future delivery
   */
  async scheduleMessage(queueType, priority, payload, deliveryTime, options = {}) {
    const now = Date.now();
    const delay = new Date(deliveryTime).getTime() - now;

    if (delay <= 0) {
      throw new Error('Delivery time must be in the future');
    }

    return this.publish(queueType, priority, payload, {
      ...options,
      delay,
      metadata: {
        ...options.metadata,
        scheduledFor: deliveryTime,
      },
    });
  }
}

// Export singleton instance
module.exports = new QueueProducer();
