require('dotenv').config();
const app = require('./app');
const database = require('./config/database');
const queueConnection = require('./queues/connection');
const logger = require('./config/logger').createModuleLogger('server');

/**
 * SERVER STARTUP
 * ==============
 * 
 * Initializes database, queue connections, and HTTP server earg esrg
 */

const PORT = process.env.PORT || 3000;
let server;

/**
 * Start server
 */
async function startServer() {
  try {
    // Connect to MongoDB
    await database.connect();
    logger.info('Database connected');

    // Connect to RabbitMQ
    await queueConnection.connect();
    logger.info('Queue system connected');

    // Start HTTP server
    server = app.listen(PORT, () => {
      logger.info(`Server started on port ${PORT}`, {
        env: process.env.NODE_ENV,
        port: PORT,
      });
    });

    // Setup graceful shutdown
    setupGracefulShutdown();
  } catch (error) {
    logger.error('Failed to start server', {
      error: error.message,
      stack: error.stack,
    });
    process.exit(1);
  }
}

/**
 * Graceful shutdown handler
 */
function setupGracefulShutdown() {
  const shutdown = async (signal) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);

    // Stop accepting new connections
    server.close(async () => {
      logger.info('HTTP server closed');

      try {
        // Close database connection
        await database.disconnect();
        logger.info('Database disconnected');

        // Close queue connection
        await queueConnection.close();
        logger.info('Queue connection closed');

        logger.info('Graceful shutdown completed');
        process.exit(0);
      } catch (error) {
        logger.error('Error during shutdown', {
          error: error.message,
        });
        process.exit(1);
      }
    });

    // Force shutdown after 30 seconds
    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 30000);
  };

  // Handle shutdown signals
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

// Start the server
startServer();
