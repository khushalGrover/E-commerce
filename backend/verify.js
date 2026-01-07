#!/usr/bin/env node

/**
 * SYSTEM VERIFICATION SCRIPT
 * ==========================
 * 
 * Run this script to verify the system is properly configured
 */

require('dotenv').config();
const mongoose = require('mongoose');

const checks = [];

// Color codes for terminal
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  reset: '\x1b[0m',
};

function log(message, type = 'info') {
  const color = type === 'success' ? colors.green : type === 'error' ? colors.red : colors.yellow;
  console.log(`${color}${message}${colors.reset}`);
}

async function checkEnvironmentVariables() {
  log('\n📋 Checking environment variables...', 'info');
  
  const required = [
    'MONGODB_URI',
    'RABBITMQ_URL',
    'JWT_ACCESS_SECRET',
    'JWT_REFRESH_SECRET',
    'SMTP_HOST',
    'SMTP_PORT',
    'SMTP_USER',
    'SMTP_PASS',
  ];

  let allPresent = true;
  for (const variable of required) {
    if (!process.env[variable]) {
      log(`  ❌ Missing: ${variable}`, 'error');
      allPresent = false;
    } else {
      log(`  ✅ ${variable}`, 'success');
    }
  }

  return allPresent;
}

async function checkMongoDBConnection() {
  log('\n🗄️  Checking MongoDB connection...', 'info');
  
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    log('  ✅ MongoDB connected successfully', 'success');
    await mongoose.disconnect();
    return true;
  } catch (error) {
    log(`  ❌ MongoDB connection failed: ${error.message}`, 'error');
    return false;
  }
}

async function checkRabbitMQConnection() {
  log('\n🐰 Checking RabbitMQ connection...', 'info');
  
  try {
    const amqp = require('amqplib');
    const connection = await amqp.connect(process.env.RABBITMQ_URL);
    log('  ✅ RabbitMQ connected successfully', 'success');
    await connection.close();
    return true;
  } catch (error) {
    log(`  ❌ RabbitMQ connection failed: ${error.message}`, 'error');
    return false;
  }
}

async function checkProjectStructure() {
  log('\n📁 Checking project structure...', 'info');
  
  const fs = require('fs');
  const path = require('path');
  
  const requiredPaths = [
    'src/queues/connection.js',
    'src/queues/producer.js',
    'src/queues/consumers/email.consumer.js',
    'src/services/auth.service.js',
    'src/models/user.model.js',
    'src/server.js',
  ];

  let allPresent = true;
  for (const filePath of requiredPaths) {
    const fullPath = path.join(__dirname, filePath);
    if (fs.existsSync(fullPath)) {
      log(`  ✅ ${filePath}`, 'success');
    } else {
      log(`  ❌ Missing: ${filePath}`, 'error');
      allPresent = false;
    }
  }

  return allPresent;
}

async function runVerification() {
  console.log('\n' + '='.repeat(60));
  console.log('🔍 AUTH-QUEUE-SYSTEM VERIFICATION');
  console.log('='.repeat(60));

  const results = {
    env: await checkEnvironmentVariables(),
    structure: await checkProjectStructure(),
    mongodb: await checkMongoDBConnection(),
    rabbitmq: await checkRabbitMQConnection(),
  };

  console.log('\n' + '='.repeat(60));
  console.log('📊 VERIFICATION RESULTS');
  console.log('='.repeat(60));

  const allPassed = Object.values(results).every((r) => r);

  if (allPassed) {
    log('\n✅ All checks passed! System is ready.', 'success');
    log('\nNext steps:', 'info');
    log('  1. docker-compose up -d', 'info');
    log('  2. Visit http://localhost:3000/health', 'info');
    log('  3. Visit http://localhost:15672 for RabbitMQ UI', 'info');
  } else {
    log('\n❌ Some checks failed. Please fix the issues above.', 'error');
    process.exit(1);
  }
}

// Run verification
runVerification().catch((error) => {
  log(`\n❌ Verification failed: ${error.message}`, 'error');
  process.exit(1);
});
