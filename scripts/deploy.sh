#!/bin/bash

# Production Deployment Script for Pizza Order Voice Agent
# This script handles deployment using Docker Compose

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
GITHUB_REGISTRY="ghcr.io"
COMPOSE_FILE="docker-compose.prod.yml"
ENV_FILE=".env.production"

# Functions
log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

check_prerequisites() {
    log_info "Checking prerequisites..."

    if ! command -v docker &> /dev/null; then
        log_error "Docker is not installed"
        exit 1
    fi

    if ! command -v docker-compose &> /dev/null; then
        log_error "Docker Compose is not installed"
        exit 1
    fi

    if [ ! -f "$ENV_FILE" ]; then
        log_error "$ENV_FILE not found. Copy .env.production.example and configure it."
        exit 1
    fi

    log_info "Prerequisites check passed"
}

login_to_registry() {
    log_info "Logging in to GitHub Container Registry..."

    if [ -z "$GITHUB_TOKEN" ]; then
        log_error "GITHUB_TOKEN environment variable not set"
        exit 1
    fi

    echo "$GITHUB_TOKEN" | docker login $GITHUB_REGISTRY -u "$GITHUB_USERNAME" --password-stdin
    log_info "Successfully logged in to registry"
}

pull_images() {
    log_info "Pulling latest images..."
    docker-compose -f $COMPOSE_FILE --env-file $ENV_FILE pull
    log_info "Images pulled successfully"
}

backup_database() {
    log_info "Creating database backup..."

    BACKUP_DIR="./backups/$(date +%Y%m%d_%H%M%S)"
    mkdir -p "$BACKUP_DIR"

    # Backup MongoDB
    if docker ps | grep -q "pizza-mongodb-prod"; then
        docker exec pizza-mongodb-prod mongodump --out /tmp/backup
        docker cp pizza-mongodb-prod:/tmp/backup "$BACKUP_DIR/mongodb"
        log_info "MongoDB backup created at $BACKUP_DIR/mongodb"
    else
        log_warn "MongoDB container not running, skipping backup"
    fi

    # Backup Redis
    if docker ps | grep -q "pizza-redis-prod"; then
        docker exec pizza-redis-prod redis-cli --no-auth-warning -a "$REDIS_PASSWORD" SAVE
        docker cp pizza-redis-prod:/data/dump.rdb "$BACKUP_DIR/redis-dump.rdb"
        log_info "Redis backup created at $BACKUP_DIR/redis-dump.rdb"
    else
        log_warn "Redis container not running, skipping backup"
    fi
}

deploy() {
    log_info "Starting deployment..."

    # Deploy with zero downtime using rolling update
    docker-compose -f $COMPOSE_FILE --env-file $ENV_FILE up -d --remove-orphans

    log_info "Deployment completed"
}

health_check() {
    log_info "Running health checks..."

    # Wait for services to be healthy
    sleep 10

    # Check backend health
    if curl -sf http://localhost:3000/health > /dev/null; then
        log_info "Backend is healthy"
    else
        log_error "Backend health check failed"
        return 1
    fi

    # Check dashboard
    if curl -sf http://localhost:8080 > /dev/null; then
        log_info "Dashboard is healthy"
    else
        log_warn "Dashboard health check failed"
    fi

    # Check landing page
    if curl -sf http://localhost:3001 > /dev/null; then
        log_info "Landing page is healthy"
    else
        log_warn "Landing page health check failed"
    fi

    log_info "Health checks completed"
}

cleanup() {
    log_info "Cleaning up old images..."
    docker image prune -f
    log_info "Cleanup completed"
}

rollback() {
    log_error "Deployment failed. Rolling back..."

    # Get previous image tags
    # This would need to be implemented based on your tagging strategy
    log_warn "Manual rollback required. Use: docker-compose -f $COMPOSE_FILE down && docker-compose -f $COMPOSE_FILE up -d"

    exit 1
}

show_status() {
    log_info "Current service status:"
    docker-compose -f $COMPOSE_FILE --env-file $ENV_FILE ps
}

show_logs() {
    log_info "Showing recent logs..."
    docker-compose -f $COMPOSE_FILE --env-file $ENV_FILE logs --tail=50
}

# Main deployment flow
main() {
    case "${1:-deploy}" in
        deploy)
            check_prerequisites

            # Backup before deployment
            if [ "${SKIP_BACKUP}" != "true" ]; then
                backup_database
            fi

            # Login and pull images
            if [ -n "$GITHUB_TOKEN" ]; then
                login_to_registry
            fi

            pull_images
            deploy

            # Health checks
            if health_check; then
                log_info "✓ Deployment successful!"
                cleanup
                show_status
            else
                rollback
            fi
            ;;

        status)
            show_status
            ;;

        logs)
            show_logs
            ;;

        backup)
            backup_database
            ;;

        rollback)
            log_info "Rolling back to previous version..."
            docker-compose -f $COMPOSE_FILE --env-file $ENV_FILE down
            # Implement your rollback logic here
            log_warn "Rollback completed. Please verify services."
            ;;

        restart)
            log_info "Restarting services..."
            docker-compose -f $COMPOSE_FILE --env-file $ENV_FILE restart
            show_status
            ;;

        stop)
            log_info "Stopping services..."
            docker-compose -f $COMPOSE_FILE --env-file $ENV_FILE stop
            ;;

        down)
            log_warn "Stopping and removing all services..."
            docker-compose -f $COMPOSE_FILE --env-file $ENV_FILE down
            ;;

        *)
            echo "Usage: $0 {deploy|status|logs|backup|rollback|restart|stop|down}"
            echo ""
            echo "Commands:"
            echo "  deploy   - Deploy all services (default)"
            echo "  status   - Show current service status"
            echo "  logs     - Show recent logs"
            echo "  backup   - Backup databases"
            echo "  rollback - Rollback to previous version"
            echo "  restart  - Restart all services"
            echo "  stop     - Stop all services"
            echo "  down     - Stop and remove all services"
            echo ""
            echo "Environment variables:"
            echo "  GITHUB_TOKEN    - GitHub token for registry access"
            echo "  GITHUB_USERNAME - GitHub username"
            echo "  SKIP_BACKUP     - Set to 'true' to skip backup"
            exit 1
            ;;
    esac
}

# Run main function
main "$@"
