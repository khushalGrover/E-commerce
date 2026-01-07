# 🔔 Push Notification Queue Setup Guide

This queue system supports push notifications via Firebase Cloud Messaging (FCM). Currently disabled.

## 🔧 To Enable Notification Queue

### Step 1: Uncomment in connection.js

Edit `backend/src/queues/connection.js`:
```javascript
const QUEUE_TYPES = {
  EMAIL: 'email',
  SMS: 'sms',
  NOTIFICATION: 'notification',  // Uncomment this line
};
```

### Step 2: Configure Firebase

Add to `backend/.env.development`:
```bash
# Firebase Configuration
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY=your-private-key
FIREBASE_CLIENT_EMAIL=your-client-email
```

Or use service account JSON:
```bash
FIREBASE_SERVICE_ACCOUNT_PATH=./config/firebase-adminsdk.json
```

### Step 3: Update notification.consumer.js

Edit `backend/src/queues/consumers/notification.consumer.js`:
```javascript
const admin = require('firebase-admin');

admin.initializeApp({
  credential: admin.credential.cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    privateKey: process.env.FIREBASE_PRIVATE_KEY,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  })
});

async function sendPushNotification(deviceToken, notification) {
  await admin.messaging().send({
    token: deviceToken,
    notification: {
      title: notification.title,
      body: notification.body
    },
    data: notification.data || {}
  });
}
```

### Step 4: Start Consumer

Uncomment in `docker-compose.dev.yml`:
```yaml
  notification_consumer:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: dev_notification_consumer
    restart: unless-stopped
    command: npm run consumer:notification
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

### Step 5: Install Firebase Admin
```bash
cd backend
npm install firebase-admin
```

### Step 6: Restart Services
```bash
docker-compose -f docker-compose.dev.yml down
docker-compose -f docker-compose.dev.yml up -d
```

## 🔔 Usage
```javascript
const { publishToQueue } = require('./queues/producer');

await publishToQueue('notification', {
  deviceToken: 'user-device-token',
  title: 'New Order',
  body: 'Your order has been confirmed!',
  data: {
    orderId: '12345',
    type: 'order_confirmation'
  }
}, 'high');
```

## 🎯 Integration Points

Currently, notifications would be sent on:
- New order placed
- Order status updates
- Payment confirmations
- Promotional messages

See `backend/src/services/auth.service.js` for integration points (currently commented out).