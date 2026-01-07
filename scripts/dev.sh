#!/bin/bash

# Development Start Script
# =========================

set -e

echo "🚀 Starting development environment..."

# Check Docker
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed"
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed"
    exit 1
fi

# Stop any running containers
echo "Stopping existing containers..."
docker-compose -f docker-compose.dev.yml down

# Start services
echo "Starting services..."
docker-compose -f docker-compose.dev.yml up -d --build

# Wait for services
echo "Waiting for services to start..."
sleep 10

# Check status
echo "Service status:"
docker-compose -f docker-compose.dev.yml ps

# Display logs
echo ""
echo "=========================================="
echo "✅ Development environment is running!"
echo "=========================================="
echo ""
echo "Access:"
echo "  - Frontend: http://localhost (via Nginx)"
echo "  - Frontend Direct: http://localhost:3001"
echo "  - Backend: http://localhost:3000"
echo "  - RabbitMQ UI: http://localhost:15672 (admin/admin123)"
echo "  - MongoDB: mongodb://admin:admin123@localhost:27017"
echo ""
echo "Commands:"
echo "  - View logs: docker-compose -f docker-compose.dev.yml logs -f"
echo "  - Stop: docker-compose -f docker-compose.dev.yml down"
echo "  - Restart: docker-compose -f docker-compose.dev.yml restart"
echo ""
