# 🚀 Auth Queue System - Production Ready

Complete authentication system with RabbitMQ queue architecture, Next.js frontend, and Nginx reverse proxy.

---

## 📂 Project Structure

```
project-root/
├── backend/                    # Node.js Backend
│   ├── src/                    # Source code
│   │   ├── config/            # Configuration (DB, Logger)
│   │   ├── models/            # Mongoose models
│   │   ├── services/          # Business logic
│   │   ├── queues/            # RabbitMQ system ⭐
│   │   ├── middleware/        # Express middleware
│   │   ├── routes/            # API routes
│   │   └── server.js          # Entry point
│   ├── config/                # Config files
│   ├── examples/              # Usage examples
│   ├── Dockerfile             # Backend container
│   ├── .env.development       # Dev environment
│   ├── .env.production        # Prod environment
│   └── package.json           # Dependencies
│
├── frontend/                   # Next.js Frontend
│   ├── Dockerfile             # Frontend container
│   ├── .env.development       # Dev environment
│   ├── .env.production        # Prod environment
│   └── package.json           # Dependencies
│
├── nginx/                      # Reverse Proxy
│   ├── nginx.dev.conf         # Development config
│   ├── nginx.prod.conf        # Production config (with SSL)
│   └── ssl/                   # SSL certificates (generated)
│
├── docs/                       # Documentation
│   ├── README.md              # This file
│   ├── ARCHITECTURE.md        # Technical details
│   ├── DEPLOYMENT_GUIDE.md    # Deployment instructions
│   └── SSL_SETUP.md           # SSL certificate guide
│
├── scripts/                    # Utility scripts
│   ├── deploy.sh              # Production deployment ⭐
│   └── dev.sh                 # Development start ⭐
│
├── docker-compose.yml          # Production compose ⭐
├── docker-compose.dev.yml      # Development compose ⭐
├── .env                        # Root environment (production) ⭐
└── .gitignore                 # Git ignore rules
```

---

## 🚀 Quick Start

### Development (Local)

```bash
# 1. Clone repository
git clone <your-repo>
cd auth-queue-system

# 2. Start development environment
chmod +x scripts/dev.sh


# 3. Access application
# Frontend: http://localhost
# Backend: http://localhost:3000
# RabbitMQ UI: http://localhost:15672
```

### Production (EC2)

```bash
# 1. Configure environment
cp .env .env.production
nano .env  # Update with your settings

# 2. Deploy
chmod +x scripts/deploy.sh
./scripts/deploy.sh

# 3. Setup SSL (optional but recommended)
# See docs/SSL_SETUP.md
```

---

## ⚙️ Configuration

### Root `.env` (Production)

```bash
# Domain
DOMAIN=yourdomain.com
FRONTEND_URL=https://yourdomain.com
BACKEND_URL=https://yourdomain.com/api

# Database
MONGO_ROOT_USER=admin
MONGO_ROOT_PASS=CHANGE_THIS_STRONG_PASSWORD
MONGO_DATABASE=auth_db

# Queue
RABBITMQ_USER=admin
RABBITMQ_PASS=CHANGE_THIS_STRONG_PASSWORD

# Cache
REDIS_PASSWORD=CHANGE_THIS_STRONG_PASSWORD

# JWT (Generate with: openssl rand -base64 32)
JWT_ACCESS_SECRET=YOUR_32_CHAR_SECRET
JWT_REFRESH_SECRET=YOUR_DIFFERENT_32_CHAR_SECRET

# Email (SendGrid recommended)
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=SG.your-api-key
SMTP_FROM=noreply@yourdomain.com
```

### Backend Environment

- **Development**: `backend/.env.development`
- **Production**: `backend/.env.production` (reads from root `.env`)

### Frontend Environment

- **Development**: `frontend/.env.development`
- **Production**: `frontend/.env.production` (reads from root `.env`)

---

## 🏗️ Architecture

```
Internet → Nginx → {
    /api/*  → Backend (Node.js)
    /*      → Frontend (Next.js)
}

Backend → {
    MongoDB (Database)
    RabbitMQ (Queue)
    Redis (Cache)
}

RabbitMQ → {
    Email Consumer
    SMS Consumer
    Notification Consumer
}
```

---

## 📦 Docker Services

### Development (`docker-compose.dev.yml`)

| Service | Port | Description |
|---------|------|-------------|
| nginx | 80 | Reverse proxy |
| frontend | 3001 | Next.js (hot reload) |
| backend | 3000 | Node.js API |
| mongodb | 27017 | Database |
| rabbitmq | 5672, 15672 | Message broker + UI |
| redis | 6379 | Cache |
| email_consumer | - | Email worker |
| sms_consumer | - | SMS worker |
| notification_consumer | - | Notification worker |

### Production (`docker-compose.yml`)

Same services but optimized:
- No hot reload
- SSL/HTTPS support
- Production builds
- Resource limits
- Health checks

---

## 🔧 Common Commands

### Development

```bash
# Start
./scripts/dev.sh

# Stop
docker-compose -f docker-compose.dev.yml down

# View logs
docker-compose -f docker-compose.dev.yml logs -f

# Restart service
docker-compose -f docker-compose.dev.yml restart backend
```

### Production

```bash
# Deploy
./scripts/deploy.sh

# Stop
docker-compose down

# View logs
docker-compose logs -f

# Restart service
docker-compose restart backend

# Scale consumers
docker-compose up -d --scale email_consumer=3
```

---

## 🔐 Security Checklist

Before going to production:

- [ ] Change all default passwords in `.env`
- [ ] Generate strong JWT secrets (32+ characters)
- [ ] Use production SMTP service (SendGrid/AWS SES)
- [ ] Setup SSL certificate (see `docs/SSL_SETUP.md`)
- [ ] Configure firewall (ports 22, 80, 443)
- [ ] Enable MongoDB authentication
- [ ] Review nginx security headers
- [ ] Setup backup cron jobs
- [ ] Configure monitoring
- [ ] Test failure scenarios

---

## 📚 Documentation

| File | Description |
|------|-------------|
| `docs/ARCHITECTURE.md` | Technical architecture deep-dive |
| `docs/DEPLOYMENT_GUIDE.md` | Complete deployment guide |
| `docs/SSL_SETUP.md` | SSL/HTTPS setup instructions |
| `backend/examples/` | Code examples for API usage |

---

## 🐛 Troubleshooting

### Services won't start

```bash
# Check logs
docker-compose logs -f

# Rebuild
docker-compose up -d --build --force-recreate
```

### Database connection error

```bash
# Check MongoDB logs
docker-compose logs mongodb

# Verify connection string in .env
```

### Email not sending

```bash
# Check consumer logs
docker-compose logs email_consumer

# Verify SMTP credentials in .env
```

### Port already in use

```bash
# Stop all containers
docker-compose down

# Check what's using the port
sudo lsof -i :80
sudo lsof -i :3000
```

---

## 📊 Monitoring

### Health Checks

```bash
# API health
curl http://localhost/health

# Service status
docker-compose ps

# Resource usage
docker stats
```

### Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend

# Last 100 lines
docker-compose logs --tail=100
```

---

## 🔄 Updating

```bash
# Pull latest code
git pull origin main

# Rebuild and restart
docker-compose up -d --build

# Check status
docker-compose ps
```

---

## 💾 Backup

### MongoDB Backup

```bash
# Create backup
docker exec prod_mongodb mongodump --archive=/data/backup.archive

# Copy to host
docker cp prod_mongodb:/data/backup.archive ./backup_$(date +%Y%m%d).archive

# Restore
docker cp ./backup.archive prod_mongodb:/data/backup.archive
docker exec prod_mongodb mongorestore --archive=/data/backup.archive
```

### Automated Backups

```bash
# Edit crontab
crontab -e

# Add daily backup at 2 AM
0 2 * * * /path/to/scripts/backup.sh
```

---

## 🌐 Nginx Routing

### Development
- `http://localhost` → Nginx → Routes to services

### Production
- `http://yourdomain.com` → Redirects to HTTPS
- `https://yourdomain.com/api/*` → Backend API
- `https://yourdomain.com/*` → Frontend

---

## 🎯 Features

### Backend
✅ JWT Authentication (access + refresh tokens)  
✅ User registration with email verification  
✅ Password reset flow  
✅ Account lockout protection  
✅ Role-based access control  

### Queue System
✅ RabbitMQ with priority queues  
✅ Email queue (Nodemailer)  
✅ SMS queue (stub for Twilio)  
✅ Notification queue (stub for Firebase)  
✅ Dead Letter Queue (DLQ)  
✅ Automatic retry with backoff  

### DevOps
✅ Docker & Docker Compose  
✅ Nginx reverse proxy  
✅ SSL/HTTPS support  
✅ Health checks  
✅ Graceful shutdown  
✅ Hot reload (development)  

---

## 💰 Cost Estimate (AWS)

### EC2 Production
- t3.medium: ~$30/month
- 30GB storage: ~$3/month
- **Total: ~$33/month**

### Additional (Optional)
- Domain: ~$12/year
- SendGrid: Free (100 emails/day)
- Cloudflare: Free tier

---

## 🆘 Support

**Need help?**

1. Check logs: `docker-compose logs -f`
2. Review documentation in `docs/`
3. Check service status: `docker-compose ps`
4. Verify environment variables in `.env`

**Common issues:**
- Port conflicts → Stop other services
- Permission denied → Use `sudo` or add user to docker group
- Build failures → Clear Docker cache: `docker system prune -a`

---

## 📞 Quick Reference

```bash
# Development
./scripts/dev.sh                              # Start dev environment
docker-compose -f docker-compose.dev.yml down # Stop dev

# Production
./scripts/deploy.sh                           # Deploy production
docker-compose down                           # Stop production
docker-compose logs -f                        # View logs

# Maintenance
docker-compose restart backend                # Restart service
docker-compose up -d --scale email_consumer=3 # Scale consumers
docker system prune                           # Clean up Docker
```

---

## 🎉 Success!

Your application is ready for production!

**Next steps:**
1. ✅ Configure `.env` file
2. ✅ Run `./scripts/deploy.sh`
3. ✅ Setup SSL (see `docs/SSL_SETUP.md`)
4. ✅ Test all endpoints
5. ✅ Monitor logs for 24 hours
6. ✅ Share with users!

---

**Built with ❤️ for production use**

Version: 1.0.0  
Last Updated: January 2025
