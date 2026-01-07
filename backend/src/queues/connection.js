const amqp = require('amqplib');
const logger = require('../config/logger').createModuleLogger('queue-connection');

/**
 * RABBITMQ ARCHITECTURE OVERVIEW
 * ================================
 * 
 * Exchange Types Used:
 * - TOPIC EXCHANGE: Main exchange for routing based on patterns
 * - DIRECT EXCHANGE: Dead Letter Exchange (DLQ)
 * 
 * Routing Strategy:
 * - Format: {service}.{priority}
 * - Examples:
 *   • email.high → Password resets, security alerts
 *   • email.normal → Welcome emails, confirmations
 *   • email.low → Marketing, newsletters
 *   • sms.high → OTP codes, urgent alerts
 *   • notification.normal → Push notifications
 * 
 * Queue Naming Convention:
 * - {service}_{priority}_queue
 * - Examples: email_high_queue, sms_normal_queue
 * 
 * Dead Letter Queue:
 * - Failed messages route to: dlq_exchange
 * - DLQ Queue: {service}_dlq
 * 
 * Durability:
 * - All exchanges: durable=true (survive broker restarts)
 * - All queues: durable=true (messages persisted to disk)
 * - Messages: persistent=true (delivery mode 2)
 */

class QueueConnectionManager {
  constructor() {
    this.connection = null;
    this.channel = null;
    this.isConnecting = false;
    this.reconnectInterval = parseInt(process.env.RABBITMQ_RECONNECT_INTERVAL) || 5000;
    this.maxReconnectAttempts = 10;
    this.reconnectAttempts = 0;
    
    // Main exchanges
    this.MAIN_EXCHANGE = 'app_exchange';
    this.DLQ_EXCHANGE = 'dlq_exchange';
    
    // Supported queue types (extensible)
    this.QUEUE_TYPES = {
      EMAIL: 'email',
    };
    
    // Priority levels
    this.PRIORITIES = {
      HIGH: 'high',
      NORMAL: 'normal',
      LOW: 'low',
    };
  }

  /**
   * Initialize RabbitMQ connection and setup infrastructure
   */
  async connect() {
    if (this.isConnecting) {
      logger.info('Connection attempt already in progress');
      return;
    }

    this.isConnecting = true;

    try {
      // Create connection
      this.connection = await amqp.connect(process.env.RABBITMQ_URL, {
        heartbeat: 60,
      });

      logger.info('RabbitMQ connection established');

      // Create channel with prefetch
      this.channel = await this.connection.createChannel();
      await this.channel.prefetch(parseInt(process.env.RABBITMQ_PREFETCH_COUNT) || 10);

      logger.info('RabbitMQ channel created with prefetch');

      // Setup exchanges and queues
      await this.setupInfrastructure();

      // Handle connection events
      this.connection.on('error', (err) => {
        logger.error('RabbitMQ connection error', { error: err.message });
      });

      this.connection.on('close', () => {
        logger.warn('RabbitMQ connection closed');
        this.handleDisconnection();
      });

      this.channel.on('error', (err) => {
        logger.error('RabbitMQ channel error', { error: err.message });
      });

      this.channel.on('close', () => {
        logger.warn('RabbitMQ channel closed');
      });

      this.isConnecting = false;
      this.reconnectAttempts = 0;

      return { connection: this.connection, channel: this.channel };
    } catch (error) {
      this.isConnecting = false;
      logger.error('Failed to connect to RabbitMQ', {
        error: error.message,
        stack: error.stack,
      });
      
      await this.handleDisconnection();
      throw error;
    }
  }

  /**
   * Setup exchanges, queues, and bindings
   * This is where the magic happens - extensible architecture
   */
  async setupInfrastructure() {
    try {
      // 1. Assert main exchange (topic exchange for flexible routing)
      await this.channel.assertExchange(this.MAIN_EXCHANGE, 'topic', {
        durable: true,
        autoDelete: false,
      });
      logger.info(`Exchange asserted: ${this.MAIN_EXCHANGE}`);

      // 2. Assert Dead Letter Exchange
      await this.channel.assertExchange(this.DLQ_EXCHANGE, 'direct', {
        durable: true,
        autoDelete: false,
      });
      logger.info(`DLQ Exchange asserted: ${this.DLQ_EXCHANGE}`);

      // 3. Setup queues for each queue type and priority
      // This is extensible - add new queue types without changing core logic
      const queueConfigs = this.generateQueueConfigs();

      for (const config of queueConfigs) {
        await this.setupQueue(config);
      }

      logger.info('Queue infrastructure setup completed');
    } catch (error) {
      logger.error('Failed to setup infrastructure', {
        error: error.message,
        stack: error.stack,
      });
      throw error;
    }
  }

  /**
   * Generate queue configurations dynamically
   * To add new queue: just add to QUEUE_TYPES
   */
  generateQueueConfigs() {
    const configs = [];

    // For each queue type (email, sms, notification)
    for (const [typeKey, typeValue] of Object.entries(this.QUEUE_TYPES)) {
      // For each priority (high, normal, low)
      for (const [priorityKey, priorityValue] of Object.entries(this.PRIORITIES)) {
        configs.push({
          queueType: typeValue,
          priority: priorityValue,
          queueName: `${typeValue}_${priorityValue}_queue`,
          routingKey: `${typeValue}.${priorityValue}`,
          dlqName: `${typeValue}_${priorityValue}_dlq`,
        });
      }
    }

    return configs;
  }

  /**
   * Setup individual queue with DLQ support
   */
  async setupQueue(config) {
    const { queueName, routingKey, dlqName } = config;

    try {
      // 1. Assert DLQ first
      await this.channel.assertQueue(dlqName, {
        durable: true,
        autoDelete: false,
      });

      // 2. Bind DLQ to DLQ exchange
      await this.channel.bindQueue(dlqName, this.DLQ_EXCHANGE, dlqName);

      // 3. Assert main queue with DLQ configuration
      await this.channel.assertQueue(queueName, {
        durable: true,
        autoDelete: false,
        arguments: {
          'x-dead-letter-exchange': this.DLQ_EXCHANGE,
          'x-dead-letter-routing-key': dlqName,
          // Message TTL: 24 hours (optional)
          'x-message-ttl': 86400000,
        },
      });

      // 4. Bind queue to main exchange with routing key
      await this.channel.bindQueue(queueName, this.MAIN_EXCHANGE, routingKey);

      logger.info(`Queue setup completed`, {
        queue: queueName,
        routingKey,
        dlq: dlqName,
      });
    } catch (error) {
      logger.error(`Failed to setup queue: ${queueName}`, {
        error: error.message,
      });
      throw error;
    }
  }

  /**
   * Handle disconnection with exponential backoff
   */
  async handleDisconnection() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      logger.error('Max reconnection attempts reached. Exiting...');
      process.exit(1);
    }

    this.reconnectAttempts++;
    const delay = this.reconnectInterval * Math.pow(2, this.reconnectAttempts - 1);

    logger.info(`Attempting reconnection in ${delay}ms (attempt ${this.reconnectAttempts})`);

    setTimeout(() => {
      this.connect().catch((err) => {
        logger.error('Reconnection failed', { error: err.message });
      });
    }, delay);
  }

  /**
   * Publish message to queue (used by producer)
   */
  async publish(queueType, priority, payload, options = {}) {
    if (!this.channel) {
      throw new Error('Channel not initialized. Call connect() first.');
    }

    const routingKey = `${queueType}.${priority}`;
    
    const messageOptions = {
      persistent: true, // Persist to disk
      contentType: 'application/json',
      timestamp: Date.now(),
      ...options,
    };

    // Add retry count for tracking
    if (!payload.metadata) {
      payload.metadata = {};
    }
    payload.metadata.retryCount = payload.metadata.retryCount || 0;
    payload.metadata.publishedAt = new Date().toISOString();

    const messageBuffer = Buffer.from(JSON.stringify(payload));

    return this.channel.publish(
      this.MAIN_EXCHANGE,
      routingKey,
      messageBuffer,
      messageOptions
    );
  }

  /**
   * Consume messages from queue (used by consumers)
   */
  async consume(queueName, handler, options = {}) {
    if (!this.channel) {
      throw new Error('Channel not initialized. Call connect() first.');
    }

    return this.channel.consume(
      queueName,
      async (msg) => {
        if (!msg) return;

        try {
          const content = JSON.parse(msg.content.toString());
          await handler(content, msg);
          
          // Acknowledge message on success
          this.channel.ack(msg);
        } catch (error) {
          logger.error('Error processing message', {
            queue: queueName,
            error: error.message,
            content: msg.content.toString(),
          });

          // Check retry count
          const content = JSON.parse(msg.content.toString());
          const retryCount = content.metadata?.retryCount || 0;
          const maxRetries = parseInt(process.env.EMAIL_MAX_RETRIES) || 3;

          if (retryCount < maxRetries) {
            // Reject and requeue with incremented retry count
            logger.info(`Requeuing message (retry ${retryCount + 1}/${maxRetries})`);
            this.channel.nack(msg, false, false); // Will go to DLQ via x-dead-letter
          } else {
            // Max retries reached, send to DLQ
            logger.warn('Max retries reached, sending to DLQ', {
              queue: queueName,
              retryCount,
            });
            this.channel.nack(msg, false, false);
          }
        }
      },
      { noAck: false, ...options }
    );
  }

  /**
   * Get channel instance
   */
  getChannel() {
    if (!this.channel) {
      throw new Error('Channel not initialized. Call connect() first.');
    }
    return this.channel;
  }

  /**
   * Get connection instance
   */
  getConnection() {
    if (!this.connection) {
      throw new Error('Connection not initialized. Call connect() first.');
    }
    return this.connection;
  }

  /**
   * Graceful shutdown
   */
  async close() {
    try {
      if (this.channel) {
        await this.channel.close();
        logger.info('RabbitMQ channel closed');
      }
      if (this.connection) {
        await this.connection.close();
        logger.info('RabbitMQ connection closed');
      }
    } catch (error) {
      logger.error('Error closing RabbitMQ connection', {
        error: error.message,
      });
    }
  }
}

// Export singleton instance
module.exports = new QueueConnectionManager();
