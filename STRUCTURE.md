# 📂 Complete Project Structure

```
auth-queue-system/
│
├── 📁 backend/                          # Node.js Backend Service
│   ├── 📁 src/                          # Source code
│   │   ├── 📁 config/                   # Configuration
│   │   │   ├── database.js             # MongoDB connection
│   │   │   └── logger.js               # Winston logger
│   │   │
│   │   ├── 📁 models/                   # Database models
│   │   │   └── user.model.js           # User schema
│   │   │
│   │   ├── 📁 services/                 # Business logic
│   │   │   ├── auth.service.js         # Authentication
│   │   │   ├── jwt.service.js          # JWT tokens
│   │   │   └── email.service.js        # Email sending
│   │   │
│   │   ├── 📁 queues/                   # RabbitMQ System ⭐
│   │   │   ├── connection.js           # Queue manager
│   │   │   ├── producer.js             # Generic producer
│   │   │   └── 📁 consumers/           # Queue workers
│   │   │       ├── email.consumer.js   # Email worker
│   │   │       ├── sms.consumer.js     # SMS worker
│   │   │       └── notification.consumer.js  # Notification worker
│   │   │
│   │   ├── 📁 middleware/               # Express middleware
│   │   │   ├── auth.middleware.js      # JWT auth
│   │   │   ├── validation.middleware.js # Input validation
│   │   │   ├── error.middleware.js     # Error handling
│   │   │   └── rateLimit.middleware.js # Rate limiting
│   │   │
│   │   ├── 📁 routes/                   # API routes
│   │   │   └── auth.routes.js          # Auth endpoints
│   │   │
│   │   ├── app.js                       # Express app
│   │   └── server.js                    # HTTP server
│   │
│   ├── 📁 config/                       # Config files
│   │   └── rabbitmq.conf               # RabbitMQ settings
│   │
│   ├── 📁 examples/                     # Usage examples
│   │   ├── queue-examples.js           # Queue usage
│   │   └── api-examples.js             # API usage
│   │
│   ├── 📄 Dockerfile                    # Backend container
│   ├── 📄 .env.development              # Dev environment
│   ├── 📄 .env.production               # Prod environment
│   ├── 📄 package.json                  # Dependencies
│   └── 📄 verify.js                     # System verification
│
├── 📁 frontend/                         # Next.js Frontend
│   ├── 📁 public/                       # Static files (create)
│   ├── 📁 src/                          # Source code (create)
│   │   ├── 📁 app/                      # Next.js app directory
│   │   ├── 📁 components/               # React components
│   │   ├── 📁 lib/                      # Utilities
│   │   │   └── api.js                  # API client
│   │   └── 📁 context/                  # React context
│   │       └── AuthContext.js          # Auth provider
│   │
│   ├── 📄 Dockerfile                    # Frontend container
│   ├── 📄 .env.development              # Dev environment
│   ├── 📄 .env.production               # Prod environment
│   ├── 📄 package.json                  # Dependencies
│   └── 📄 next.config.js                # Next.js config
│
├── 📁 nginx/                            # Reverse Proxy
│   ├── 📄 nginx.dev.conf                # Development config
│   ├── 📄 nginx.prod.conf               # Production config (SSL)
│   ├── 📁 ssl/                          # SSL certificates (create)
│   └── 📁 certbot/                      # Certbot files (create)
│
├── 📁 docs/                             # Documentation
│   ├── 📄 README.md                     # Main documentation
│   ├── 📄 ARCHITECTURE.md               # Technical details
│   ├── 📄 DEPLOYMENT_GUIDE.md           # Deployment guide
│   ├── 📄 QUICKSTART.md                 # Quick start
│   └── 📄 SSL_SETUP.md                  # SSL setup
│
├── 📁 scripts/                          # Utility Scripts
│   ├── 📄 deploy.sh ⭐                   # Production deployment
│   ├── 📄 dev.sh ⭐                      # Development start
│   └── 📄 backup.sh                     # Backup script
│
├── 📄 docker-compose.yml ⭐              # Production compose
├── 📄 docker-compose.dev.yml ⭐          # Development compose
├── 📄 .env ⭐                            # Root environment (prod)
├── 📄 .gitignore                        # Git ignore
└── 📄 README.md ⭐                       # Project README

```

---

## 🎯 Key Files Explained

### Root Level

| File | Purpose |
|------|---------|
| `docker-compose.yml` | Production setup - 9 services |
| `docker-compose.dev.yml` | Development setup with hot reload |
| `.env` | Root environment variables (production) |
| `README.md` | Main project documentation |

### Backend Files

| File | Purpose |
|------|---------|
| `src/queues/connection.js` | RabbitMQ connection manager (extensible) |
| `src/queues/producer.js` | Generic message publisher |
| `src/queues/consumers/*.consumer.js` | Queue workers (email, SMS, notification) |
| `src/services/auth.service.js` | Authentication business logic |
| `src/routes/auth.routes.js` | API endpoints |
| `.env.development` | Backend dev environment |
| `.env.production` | Backend prod environment |

### Frontend Files

| File | Purpose |
|------|---------|
| `Dockerfile` | Next.js production container |
| `.env.development` | Frontend dev environment |
| `.env.production` | Frontend prod environment |
| `package.json` | Dependencies template |

### Nginx Files

| File | Purpose |
|------|---------|
| `nginx.dev.conf` | Dev proxy (HTTP only) |
| `nginx.prod.conf` | Prod proxy (HTTPS with SSL) |
| `ssl/` | SSL certificate storage |

### Scripts

| File | Purpose |
|------|---------|
| `deploy.sh` | One-command production deployment |
| `dev.sh` | One-command development start |

---

## 📝 Files to Create (Frontend)

You need to create your Next.js app in the `frontend/` directory:

```bash
cd frontend
npx create-next-app@latest . --typescript --tailwind --app --no-src-dir
```

Then add the API integration files:
- `lib/api.js` - API client
- `context/AuthContext.js` - Auth provider
- `components/ProtectedRoute.js` - Route guard

See `docs/` for complete examples!

---

## 🚀 Quick Start

### 1. Development
```bash
./scripts/dev.sh
```

### 2. Production
```bash
# Configure
nano .env

# Deploy
./scripts/deploy.sh
```

---

## 💡 Environment Files Hierarchy

```
Root .env (Production)
    ↓
├─→ backend/.env.production (reads from root)
└─→ frontend/.env.production (reads from root)

Separate for Development:
├─→ backend/.env.development (standalone)
└─→ frontend/.env.development (standalone)
```

---

**All files are organized following industry best practices! 🎉**
