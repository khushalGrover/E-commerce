#!/usr/bin/env node

require('dotenv').config();
const queueConnection = require('../connection');
const logger = require('../../config/logger').createModuleLogger('sms-consumer');

/**
 * SMS QUEUE CONSUMER (STUB)
 * =========================
 * 
 * Ready for integration with SMS providers like:
 * - Twilio
 * - AWS SNS
 * - Vonage (Nexmo)
 * - MessageBird
 * 
 * Current implementation: Logs SMS messages
 * Production: Uncomment integration code and add credentials
 */

class SMSConsumer {
  constructor() {
    this.isShuttingDown = false;
    this.activeJobs = 0;
    
    this.QUEUES = {
      HIGH: 'sms_high_queue',
      NORMAL: 'sms_normal_queue',
      LOW: 'sms_low_queue',
    };
  }

  async start() {
    try {
      logger.info('Starting SMS consumer...');

      // Connect to RabbitMQ
      await queueConnection.connect();

      // Consume from all priority queues
      await this.consumeQueue(this.QUEUES.HIGH, 'HIGH');
      await this.consumeQueue(this.QUEUES.NORMAL, 'NORMAL');
      await this.consumeQueue(this.QUEUES.LOW, 'LOW');

      logger.info('SMS consumer started successfully');

      this.setupGracefulShutdown();
    } catch (error) {
      logger.error('Failed to start SMS consumer', {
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
      logger.info('Processing SMS message', {
        messageId: message.id,
        priority,
        to: message.payload.to,
        retryCount: message.metadata.retryCount,
      });

      // Validate payload
      this.validateSMSPayload(message.payload);

      // STUB: Log SMS instead of sending
      // In production, replace with actual SMS sending logic
      await this.sendSMS(message.payload);

      const processingTime = Date.now() - startTime;

      logger.info('SMS sent successfully (STUB)', {
        messageId: message.id,
        priority,
        to: message.payload.to,
        processingTime: `${processingTime}ms`,
      });
    } catch (error) {
      logger.error('Failed to process SMS message', {
        messageId: message.id,
        priority,
        error: error.message,
      });
      throw error;
    } finally {
      this.activeJobs--;
    }
  }

  validateSMSPayload(payload) {
    const required = ['to', 'message'];
    const missing = required.filter((field) => !payload[field]);

    if (missing.length > 0) {
      throw new Error(`Missing required fields: ${missing.join(', ')}`);
    }

    // Validate phone number format (basic)
    if (!payload.to.match(/^\+?[1-9]\d{1,14}$/)) {
      throw new Error(`Invalid phone number: ${payload.to}`);
    }

    return true;
  }

  async sendSMS(payload) {
    // STUB IMPLEMENTATION
    logger.info('📱 SMS STUB - Would send:', {
      to: payload.to,
      message: payload.message,
      type: payload.type || 'transactional',
    });

    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 100));

    /*
     * PRODUCTION IMPLEMENTATION (Twilio example):
     * 
     * const twilio = require('twilio');
     * const client = twilio(
     *   process.env.TWILIO_ACCOUNT_SID,
     *   process.env.TWILIO_AUTH_TOKEN
     * );
     * 
     * const result = await client.messages.create({
     *   body: payload.message,
     *   from: process.env.TWILIO_PHONE_NUMBER,
     *   to: payload.to,
     * });
     * 
     * return {
     *   success: true,
     *   messageId: result.sid,
     *   status: result.status,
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
      logger.info('SMS consumer shut down successfully');
      process.exit(0);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  }
}

if (require.main === module) {
  const consumer = new SMSConsumer();
  consumer.start().catch((error) => {
    logger.error('Consumer startup failed', { error: error.message });
    process.exit(1);
  });
}

module.exports = SMSConsumer;
