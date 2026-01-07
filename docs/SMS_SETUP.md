# 📱 SMS Queue Setup Guide

This queue system supports SMS notifications via Twilio. Currently disabled.

## 🔧 To Enable SMS Queue

### Step 1: Uncomment in connection.js

Edit `backend/src/queues/connection.js`:
```javascript
const QUEUE_TYPES = {
  EMAIL: 'email',
  SMS: 'sms',  // Uncomment this line
  NOTIFICATION: 'notification',
};
```

### Step 2: Configure Twilio

Add to `backend/.env.development`:
```bash
# Twilio Configuration
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+1234567890
```

### Step 3: Update sms.consumer.js

Edit `backend/src/queues/consumers/sms.consumer.js`:
```javascript
const twilio = require('twilio');

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

async function sendSMS(phoneNumber, message) {
  await client.messages.create({
    body: message,
    from: process.env.TWILIO_PHONE_NUMBER,
    to: phoneNumber
  });
}
```

### Step 4: Start Consumer

Uncomment in `docker-compose.dev.yml`:
```yaml
  sms_consumer:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: dev_sms_consumer
    restart: unless-stopped
    command: npm run consumer:sms
    env_file:
      - ./backend/.env.development
    depends_on:
      rabbitmq:
        condition: service_healthy
    volumes:
      - ./backend:/app
      - /app/node_modules
      - ./backend/logs:/app/logs
    networks:
      - app_network
```

### Step 5: Install Twilio
```bash
cd backend
npm install twilio
```

### Step 6: Restart Services
```bash
docker-compose -f docker-compose.dev.yml down
docker-compose -f docker-compose.dev.yml up -d
```

## 📞 Usage
```javascript
const { publishToQueue } = require('./queues/producer');

await publishToQueue('sms', {
  phoneNumber: '+1234567890',
  message: 'Your verification code is 123456',
  type: 'verification'
}, 'high');
```

## 🎯 Integration Points

Currently, SMS would be sent on:
- User registration (verification code)
- Password reset (OTP)
- Login alerts (optional)

See `backend/src/services/auth.service.js` for integration points (currently commented out).