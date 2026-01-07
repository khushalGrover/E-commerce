#!/bin/bash

# Production Deployment Script
# =============================

set -e

echo "🚀 Starting production deployment..."

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

print_info() { echo -e "${GREEN}[INFO]${NC} $1"; }
print_warning() { echo -e "${YELLOW}[WARNING]${NC} $1"; }
print_error() { echo -e "${RED}[ERROR]${NC} $1"; }

# Check if .env exists
if [ ! -f .env ]; then
    print_error ".env file not found!"
    print_info "Copy .env.example to .env and configure it"
    exit 1
fi

# Check Docker
if ! command -v docker &> /dev/null; then
    print_error "Docker is not installed"
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    print_error "Docker Compose is not installed"
    exit 1
fi

# Load environment variables
source .env

# Validate required variables
REQUIRED_VARS=("DOMAIN" "JWT_ACCESS_SECRET" "JWT_REFRESH_SECRET" "MONGO_ROOT_PASS" "RABBITMQ_PASS" "REDIS_PASSWORD")

for var in "${REQUIRED_VARS[@]}"; do
    if [ -z "${!var}" ]; then
        print_error "Required variable $var is not set in .env"
        exit 1
    fi
done

# Create directories
print_info "Creating necessary directories..."
mkdir -p backend/logs
mkdir -p nginx/ssl
mkdir -p nginx/certbot

# Backup if MongoDB is running
if docker ps | grep -q prod_mongodb; then
    print_info "Creating database backup..."
    BACKUP_DIR="./backups"
    mkdir -p $BACKUP_DIR
    BACKUP_FILE="$BACKUP_DIR/mongodb_backup_$(date +%Y%m%d_%H%M%S).archive"
    docker exec prod_mongodb mongodump --archive=/data/backup.archive
    docker cp prod_mongodb:/data/backup.archive $BACKUP_FILE
    print_info "Backup saved to $BACKUP_FILE"
fi

# Stop existing containers
print_info "Stopping existing containers..."
docker-compose down

# Pull latest images
print_info "Pulling latest images..."
docker-compose pull mongodb rabbitmq redis

# Build and start services
print_info "Building and starting services..."
docker-compose up -d --build

# Wait for services
print_info "Waiting for services to be healthy..."
sleep 15

# Check service status
print_info "Checking service status..."
docker-compose ps

# Test health endpoint
print_info "Testing API health..."
sleep 5
if curl -f http://localhost/health > /dev/null 2>&1; then
    print_info "✅ API is healthy!"
else
    print_warning "⚠️  API health check failed. Check logs: docker-compose logs backend"
fi

# Display info
echo ""
print_info "=========================================="
print_info "✅ Deployment completed!"
print_info "=========================================="
echo ""
print_info "Access your application:"
echo "  - Frontend: http://$DOMAIN (or http://$(curl -s ifconfig.me 2>/dev/null || echo 'YOUR_IP'))"
echo "  - API Health: http://$DOMAIN/health"
echo ""
print_info "Useful commands:"
echo "  - View logs: docker-compose logs -f"
echo "  - Restart: docker-compose restart"
echo "  - Stop: docker-compose down"
echo ""
print_warning "⚠️  Next steps:"
echo "  1. Setup SSL certificate (see docs/SSL_SETUP.md)"
echo "  2. Configure domain DNS"
echo "  3. Test all endpoints"
echo ""
