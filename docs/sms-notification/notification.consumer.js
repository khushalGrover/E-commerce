#!/usr/bin/env node

require('dotenv').config();
const queueConnection = require('../connection');
const logger = require('../../config/logger').createModuleLogger('notification-consumer');

/**
 * NOTIFICATION QUEUE CONSUMER (STUB)
 * ==================================
 * 
 * Ready for integration with notification providers:
 * - Firebase Cloud Messaging (FCM)
 * - Apple Push Notification Service (APNS)
 * - OneSignal
 * - Pusher
 * - In-app notifications
 * 
 * Current implementation: Logs notifications
 * Production: Uncomment integration code and add credentials
 */

class NotificationConsumer {
  constructor() {
    this.isShuttingDown = false;
    this.activeJobs = 0;
    
    this.QUEUES = {
      HIGH: 'notification_high_queue',
      NORMAL: 'notification_normal_queue',
      LOW: 'notification_low_queue',
    };
  }

  async start() {
    try {
      logger.info('Starting notification consumer...');

      // Connect to RabbitMQ
      await queueConnection.connect();

      // Consume from all priority queues
      await this.consumeQueue(this.QUEUES.HIGH, 'HIGH');
      await this.consumeQueue(this.QUEUES.NORMAL, 'NORMAL');
      await this.consumeQueue(this.QUEUES.LOW, 'LOW');

      logger.info('Notification consumer started successfully');

      this.setupGracefulShutdown();
    } catch (error) {
      logger.error('Failed to start notification consumer', {
        error: error.message,
        stack: error.stack,
      });
      process.exit(1);
    }
  }

  async consumeQueue(queueName, priority) {
    try {
      await queueConnection.consume(
        queueName,
        async (message, rawMsg) => {
          await this.processMessage(message, rawMsg, priority);
        }
      );

      logger.info(`Started consuming from ${queueName}`, { priority });
    } catch (error) {
      logger.error(`Failed to consume from ${queueName}`, {
        error: error.message,
        priority,
      });
      throw error;
    }
  }

  async processMessage(message, rawMsg, priority) {
    this.activeJobs++;
    const startTime = Date.now();

    try {
      logger.info('Processing notification message', {
        messageId: message.id,
        priority,
        userId: message.payload.userId,
        type: message.payload.type,
        retryCount: message.metadata.retryCount,
      });

      // Validate payload
      this.validateNotificationPayload(message.payload);

      // STUB: Log notification instead of sending
      await this.sendNotification(message.payload);

      const processingTime = Date.now() - startTime;

      logger.info('Notification sent successfully (STUB)', {
        messageId: message.id,
        priority,
        userId: message.payload.userId,
        processingTime: `${processingTime}ms`,
      });
    } catch (error) {
      logger.error('Failed to process notification message', {
        messageId: message.id,
        priority,
        error: error.message,
      });
      throw error;
    } finally {
      this.activeJobs--;
    }
  }

  validateNotificationPayload(payload) {
    const required = ['userId', 'title', 'message', 'type'];
    const missing = required.filter((field) => !payload[field]);

    if (missing.length > 0) {
      throw new Error(`Missing required fields: ${missing.join(', ')}`);
    }

    // Validate notification type
    const validTypes = ['push', 'in-app', 'email', 'sms'];
    if (!validTypes.includes(payload.type)) {
      throw new Error(`Invalid notification type: ${payload.type}`);
    }

    return true;
  }

  async sendNotification(payload) {
    // STUB IMPLEMENTATION
    logger.info('🔔 NOTIFICATION STUB - Would send:', {
      userId: payload.userId,
      type: payload.type,
      title: payload.title,
      message: payload.message,
      data: payload.data || {},
    });

    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 100));

    /*
     * PRODUCTION IMPLEMENTATION (Firebase example):
     * 
     * const admin = require('firebase-admin');
     * 
     * const message = {
     *   notification: {
     *     title: payload.title,
     *     body: payload.message,
     *   },
     *   data: payload.data || {},
     *   token: payload.deviceToken, // or topic/condition
     * };
     * 
     * const result = await admin.messaging().send(message);
     * 
     * return {
     *   success: true,
     *   messageId: result,
     * };
     */

    /*
     * IN-APP NOTIFICATION IMPLEMENTATION:
     * 
     * const Notification = require('../../models/notification.model');
     * 
     * const notification = await Notification.create({
     *   userId: payload.userId,
     *   title: payload.title,
     *   message: payload.message,
     *   type: payload.type,
     *   data: payload.data,
     *   read: false,
     *   createdAt: new Date(),
     * });
     * 
     * // Emit to WebSocket for real-time updates
     * io.to(`user:${payload.userId}`).emit('notification', notification);
     * 
     * return {
     *   success: true,
     *   notificationId: notification._id,
     * };
     */

    return {
      success: true,
      messageId: `stub-${Date.now()}`,
      status: 'sent',
    };
  }

  setupGracefulShutdown() {
    const shutdown = async (signal) => {
      if (this.isShuttingDown) return;

      this.isShuttingDown = true;
      logger.info(`Received ${signal}, shutting down gracefully...`);

      const maxWaitTime = 30000;
      const startTime = Date.now();

      while (this.activeJobs > 0) {
        if (Date.now() - startTime > maxWaitTime) {
          logger.warn('Shutdown timeout reached');
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }

      await queueConnection.close();
      logger.info('Notification consumer shut down successfully');
      process.exit(0);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  }
}

if (require.main === module) {
  const consumer = new NotificationConsumer();
  consumer.start().catch((error) => {
    logger.error('Consumer startup failed', { error: error.message });
    process.exit(1);
  });
}

module.exports = NotificationConsumer;
