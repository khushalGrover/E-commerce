const mongoose = require('mongoose');
const logger = require('./logger').createModuleLogger('database');

class Database {
  constructor() {
    this.connection = null;
  }

  async connect() {
    try {
      const options = {
        maxPoolSize: 10,
        minPoolSize: 2,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
        family: 4, // Use IPv4
      };

      this.connection = await mongoose.connect(process.env.MONGODB_URI, options);

      logger.info('MongoDB connected successfully', {
        host: this.connection.connection.host,
        name: this.connection.connection.name,
      });

      // Handle connection events
      mongoose.connection.on('error', (err) => {
        logger.error('MongoDB connection error', { error: err.message });
      });

      mongoose.connection.on('disconnected', () => {
        logger.warn('MongoDB disconnected');
      });

      mongoose.connection.on('reconnected', () => {
        logger.info('MongoDB reconnected');
      });

      return this.connection;
    } catch (error) {
      logger.error('MongoDB connection failed', {
        error: error.message,
        stack: error.stack,
      });
      process.exit(1);
    }
  }

  async disconnect() {
    if (this.connection) {
      await mongoose.disconnect();
      logger.info('MongoDB disconnected gracefully');
    }
  }

  getConnection() {
    return this.connection;
  }
}

module.exports = new Database();
