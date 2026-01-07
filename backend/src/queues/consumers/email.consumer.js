#!/usr/bin/env node

require('dotenv').config();
const queueConnection = require('../connection');
const emailService = require('../../services/email.service');
const logger = require('../../config/logger').createModuleLogger('email-consumer');

/**
 * EMAIL QUEUE CONSUMER
 * ====================
 * 
 * Processes email messages from RabbitMQ queues
 * Supports priority-based processing:
 * - HIGH priority: Password resets, security alerts
 * - NORMAL priority: Welcome emails, confirmations
 * - LOW priority: Marketing, newsletters
 * 
 * Features:
 * - Automatic retry with exponential backoff
 * - Dead Letter Queue for failed messages
 * - Graceful shutdown
 * - Concurrent processing with prefetch limit
 */

class EmailConsumer {
  constructor() {
    this.isShuttingDown = false;
    this.activeJobs = 0;
    this.maxRetries = parseInt(process.env.EMAIL_MAX_RETRIES) || 3;
    this.retryDelay = parseInt(process.env.EMAIL_RETRY_DELAY) || 5000;
    
    // Queue names for different priorities
    this.QUEUES = {
      HIGH: 'email_high_queue',
      NORMAL: 'email_normal_queue',
      LOW: 'email_low_queue',
    };
  }

  /**
   * Start consuming from all email queues
   */
  async start() {
    try {
      logger.info('Starting email consumer...');

      // Initialize email service
      await emailService.initialize();

      // Connect to RabbitMQ
      await queueConnection.connect();

      // Start consuming from each priority queue
      // High priority processes first due to prefetch and processing speed
      await this.consumeQueue(this.QUEUES.HIGH, 'HIGH');
      await this.consumeQueue(this.QUEUES.NORMAL, 'NORMAL');
      await this.consumeQueue(this.QUEUES.LOW, 'LOW');

      logger.info('Email consumer started successfully', {
        queues: Object.values(this.QUEUES),
      });

      // Setup graceful shutdown
      this.setupGracefulShutdown();
    } catch (error) {
      logger.error('Failed to start email consumer', {
        error: error.message,
        stack: error.stack,
      });
      process.exit(1);
    }
  }

  /**
   * Consume messages from a specific queue
   */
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

  /**
   * Process individual email message
   */
  async processMessage(message, rawMsg, priority) {
    this.activeJobs++;
    const startTime = Date.now();

    try {
      logger.info('Processing email message', {
        messageId: message.id,
        priority,
        to: message.payload.to,
        subject: message.payload.subject,
        retryCount: message.metadata.retryCount,
      });

      // Validate message payload
      this.validateEmailPayload(message.payload);

      // Send email using email service
      const result = await emailService.sendEmail(message.payload);

      const processingTime = Date.now() - startTime;

      logger.info('Email sent successfully', {
        messageId: message.id,
        priority,
        emailMessageId: result.messageId,
        to: message.payload.to,
        processingTime: `${processingTime}ms`,
      });

      // Store success metrics (could be sent to monitoring service)
      this.recordSuccess(priority, processingTime);
    } catch (error) {
      const processingTime = Date.now() - startTime;

      logger.error('Failed to process email message', {
        messageId: message.id,
        priority,
        to: message.payload.to,
        error: error.message,
        retryCount: message.metadata.retryCount,
        processingTime: `${processingTime}ms`,
      });

      // Record failure metrics
      this.recordFailure(priority, error.message);

      // Re-throw to trigger retry mechanism in connection manager
      throw error;
    } finally {
      this.activeJobs--;
    }
  }

  /**
   * Validate email payload structure
   */
  validateEmailPayload(payload) {
    const required = ['to', 'subject', 'template'];
    const missing = required.filter((field) => !payload[field]);

    if (missing.length > 0) {
      throw new Error(`Missing required fields: ${missing.join(', ')}`);
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(payload.to)) {
      throw new Error(`Invalid email address: ${payload.to}`);
    }

    return true;
  }

  /**
   * Record success metrics
   */
  recordSuccess(priority, processingTime) {
    // In production, send to monitoring service (Prometheus, DataDog, etc.)
    logger.debug('Email delivery success', {
      priority,
      processingTime,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Record failure metrics
   */
  recordFailure(priority, errorMessage) {
    // In production, send to monitoring service
    logger.debug('Email delivery failure', {
      priority,
      errorMessage,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Setup graceful shutdown handlers
   */
  setupGracefulShutdown() {
    const shutdown = async (signal) => {
      if (this.isShuttingDown) {
        logger.warn('Shutdown already in progress');
        return;
      }

      this.isShuttingDown = true;
      logger.info(`Received ${signal}, shutting down gracefully...`);

      // Wait for active jobs to complete
      const maxWaitTime = 30000; // 30 seconds
      const startTime = Date.now();

      while (this.activeJobs > 0) {
        const elapsedTime = Date.now() - startTime;
        if (elapsedTime > maxWaitTime) {
          logger.warn('Shutdown timeout reached, forcing exit', {
            activeJobs: this.activeJobs,
          });
          break;
        }

        logger.info('Waiting for active jobs to complete', {
          activeJobs: this.activeJobs,
          elapsed: `${elapsedTime}ms`,
        });

        await new Promise((resolve) => setTimeout(resolve, 1000));
      }

      // Close connections
      await emailService.close();
      await queueConnection.close();

      logger.info('Email consumer shut down successfully');
      process.exit(0);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    // Handle uncaught errors
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught exception', {
        error: error.message,
        stack: error.stack,
      });
      shutdown('uncaughtException');
    });

    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled rejection', {
        reason,
        promise,
      });
      shutdown('unhandledRejection');
    });
  }
}

// Start consumer if run directly
if (require.main === module) {
  const consumer = new EmailConsumer();
  consumer.start().catch((error) => {
    logger.error('Consumer startup failed', { error: error.message });
    process.exit(1);
  });
}

module.exports = EmailConsumer;
