# Complete Deployment Guide

Comprehensive guide to deploying the Pizza Order Voice Agent platform from scratch to production.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Initial Setup](#initial-setup)
3. [Local Development](#local-development)
4. [CI/CD Configuration](#cicd-configuration)
5. [Production Deployment](#production-deployment)
6. [Post-Deployment](#post-deployment)
7. [Monitoring & Maintenance](#monitoring--maintenance)

## Prerequisites

### Required Accounts

- [ ] GitHub account
- [ ] Domain name (for production)
- [ ] Server/VPS (DigitalOcean, AWS, GCP, etc.) OR Cloud platform account
- [ ] LiveKit account (for voice functionality)
- [ ] Twilio account (for phone integration)
- [ ] Google AI (Gemini API)
- [ ] Deepgram account (speech-to-text)
- [ ] Cartesia account (text-to-speech)

### Local Tools

```bash
# Required
- Docker & Docker Compose
- Git
- Node.js 20+
- Python 3.11+
- Code editor (VS Code recommended)

# Optional
- GitHub CLI (gh)
- kubectl (for Kubernetes)
- AWS CLI (for AWS deployment)
```

## Initial Setup

### 1. Clone Repository

```bash
git clone https://github.com/your-username/pizza-order-voice-agent.git
cd pizza-order-voice-agent
```

### 2. Configure Local Environment

```bash
# Backend
cd backend
cp .env.example .env
nano .env  # Fill in your values

# Agent
cd ../agent
cp .env.example .env
nano .env  # Fill in your values

# Dashboard
cd ../dashboard
cp .env.example .env
nano .env  # Fill in your values

# Landing
cd ../landing
cp .env.local.example .env.local
nano .env.local  # Fill in your values
```

### 3. Install Dependencies

```bash
# Backend
cd backend
npm install

# Agent
cd ../agent
pip install -r requirements.txt

# Dashboard
cd ../dashboard
npm install

# Landing
cd ../landing
npm install
```

## Local Development

### Start All Services

```bash
# Start infrastructure (MongoDB, Redis)
docker-compose up -d mongodb redis

# Start backend
cd backend && npm run dev

# Start agent (in new terminal)
cd agent && python main.py

# Start dashboard (in new terminal)
cd dashboard && npm run dev

# Start landing (in new terminal)
cd landing && npm run dev
```

### Access Services

- Backend API: http://localhost:3000
- Dashboard: http://localhost:5173
- Landing: http://localhost:3000
- MongoDB: localhost:27017
- Redis: localhost:6379

### Run Tests

```bash
# Backend tests
cd backend && npm test

# Agent tests
cd agent && pytest

# Dashboard tests
cd dashboard && npm test

# Landing tests
cd landing && npm test
```

## CI/CD Configuration

### 1. GitHub Repository Setup

```bash
# Enable GitHub Actions
# Already enabled by default

# Enable GitHub Container Registry
# Settings → Packages → Improve this section → Enable
```

### 2. Configure Secrets

Follow the [GitHub Secrets Guide](./GITHUB_SECRETS_GUIDE.md) to add all required secrets.

**Quick Checklist**:
- [ ] Database credentials (MONGO_ROOT_USERNAME, MONGO_ROOT_PASSWORD, REDIS_PASSWORD)
- [ ] Backend secrets (JWT_SECRET)
- [ ] LiveKit credentials
- [ ] Twilio credentials
- [ ] AI service API keys
- [ ] Deployment credentials (SSH or cloud provider)

### 3. Create Environments

**Production Environment**:
1. Go to Settings → Environments → New environment
2. Name: `production`
3. Protection rules:
   - ✅ Required reviewers: 1-2 people
   - ✅ Deployment branches: main only
4. Add environment variables:
   - BACKEND_URL
   - DASHBOARD_URL
   - LANDING_URL

**Staging Environment**:
1. Create environment: `staging`
2. Protection rules:
   - Deployment branches: develop only
3. Add staging-specific URLs

### 4. Test CI/CD Pipeline

```bash
# Create test branch
git checkout -b test/cicd-setup

# Make small change
echo "# Test" >> README.md

# Commit and push
git add .
git commit -m "test: verify CI/CD pipeline"
git push origin test/cicd-setup

# Create pull request
gh pr create --title "Test CI/CD" --body "Testing pipeline"

# Check Actions tab for workflow runs
```

## Production Deployment

### Option A: VPS/Server Deployment (Recommended for Start)

#### 1. Server Setup

```bash
# SSH to your server
ssh user@your-server.com

# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh
sudo usermod -aG docker $USER

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Verify installations
docker --version
docker-compose --version
```

#### 2. Deploy Application

```bash
# Create deployment directory
sudo mkdir -p /opt/pizza-order
sudo chown $USER:$USER /opt/pizza-order
cd /opt/pizza-order

# Clone repository
git clone https://github.com/your-username/pizza-order-voice-agent.git .

# Create production environment file
cp .env.production.example .env.production
nano .env.production  # Fill in all values

# Generate SSH key for CI/CD
ssh-keygen -t ed25519 -C "github-actions" -f ~/.ssh/github_actions
cat ~/.ssh/github_actions.pub >> ~/.ssh/authorized_keys
cat ~/.ssh/github_actions  # Copy to GitHub Secrets as SSH_PRIVATE_KEY

# Initial deployment
./scripts/deploy.sh deploy
```

#### 3. Configure Firewall

```bash
# Allow SSH
sudo ufw allow 22/tcp

# Allow HTTP/HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Allow backend API
sudo ufw allow 3000/tcp

# Enable firewall
sudo ufw enable
```

#### 4. Setup Nginx Reverse Proxy (Optional but Recommended)

```bash
# Install Nginx
sudo apt install nginx -y

# Create configuration
sudo nano /etc/nginx/sites-available/pizza-order
```

```nginx
server {
    listen 80;
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

server {
    listen 80;
    server_name dashboard.yourdomain.com;

    location / {
        proxy_pass http://localhost:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
    }
}

server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
    }
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/pizza-order /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx

# Setup SSL with Let's Encrypt
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com -d api.yourdomain.com -d dashboard.yourdomain.com
```

### Option B: Kubernetes Deployment

See [KUBERNETES_DEPLOYMENT.md](./KUBERNETES_DEPLOYMENT.md) for detailed instructions.

### Option C: AWS ECS Deployment

See [AWS_DEPLOYMENT.md](./AWS_DEPLOYMENT.md) for detailed instructions.

## Post-Deployment

### 1. Verify Deployment

```bash
# Check service health
curl https://api.yourdomain.com/health

# Check all containers running
docker ps

# View logs
docker-compose -f docker-compose.prod.yml logs -f
```

### 2. Create Admin User

```bash
# SSH to server
ssh user@your-server.com

# Access backend container
docker exec -it pizza-backend-prod sh

# Create admin user (adjust based on your auth system)
node scripts/create-admin.js
```

### 3. Configure DNS

Point your domain to server IP:

```
A    @                 -> YOUR_SERVER_IP
A    www               -> YOUR_SERVER_IP
A    api               -> YOUR_SERVER_IP
A    dashboard         -> YOUR_SERVER_IP
```

### 4. Test Complete Flow

1. Visit landing page: https://yourdomain.com
2. Make test call
3. Check dashboard: https://dashboard.yourdomain.com
4. Verify order appears
5. Test order management

## Monitoring & Maintenance

### 1. Setup Monitoring

```bash
# Start monitoring stack
docker-compose -f docker-compose.monitoring.yml up -d

# Access dashboards
# Grafana: http://your-server.com:3100
# Prometheus: http://your-server.com:9090
```

See [MONITORING_SETUP.md](./MONITORING_SETUP.md) for complete configuration.

### 2. Setup Alerts

Configure AlertManager with your notification channels:
- Slack webhooks
- Email alerts
- PagerDuty (for critical alerts)

### 3. Regular Maintenance

**Daily**:
- [ ] Check service health
- [ ] Review error logs
- [ ] Monitor active calls

**Weekly**:
- [ ] Review security scan results
- [ ] Check disk space
- [ ] Update dependencies

**Monthly**:
- [ ] Database backup
- [ ] Review and rotate secrets
- [ ] Update Docker images
- [ ] Performance optimization

**Quarterly**:
- [ ] Security audit
- [ ] Cost optimization
- [ ] Documentation update

### 4. Backup Strategy

```bash
# Automated daily backups (add to crontab)
0 2 * * * cd /opt/pizza-order && ./scripts/deploy.sh backup

# Manual backup
./scripts/deploy.sh backup

# Restore from backup
docker exec pizza-mongodb-prod mongorestore /backup/path
```

### 5. Scaling

**Vertical Scaling** (increase server resources):
```bash
# Adjust docker-compose resource limits
services:
  backend:
    deploy:
      resources:
        limits:
          cpus: '2'
          memory: 2G
```

**Horizontal Scaling** (multiple instances):
- Add load balancer
- Deploy to multiple servers
- Or migrate to Kubernetes

## Troubleshooting

### Services Won't Start

```bash
# Check logs
docker-compose -f docker-compose.prod.yml logs

# Check resource usage
docker stats

# Restart services
./scripts/deploy.sh restart
```

### High Memory Usage

```bash
# Check container resources
docker stats

# Restart specific service
docker-compose -f docker-compose.prod.yml restart backend

# Clean up unused resources
docker system prune -a
```

### Deployment Failures

```bash
# Check GitHub Actions logs
gh run list
gh run view <run-id>

# Manual deployment
./scripts/deploy.sh deploy

# Rollback if needed
./scripts/deploy.sh rollback
```

## Support & Resources

### Documentation
- [CI/CD Setup Guide](./CICD_SETUP.md)
- [GitHub Secrets Guide](./GITHUB_SECRETS_GUIDE.md)
- [Monitoring Setup](./MONITORING_SETUP.md)
- [Workflow README](../.github/workflows/README.md)

### Community
- GitHub Issues: Report bugs and request features
- Discussions: Ask questions and share knowledge

### Professional Support
For production support, monitoring, and managed services, contact [your-support-email].

## Checklist: Deployment Complete

- [ ] Local development environment working
- [ ] GitHub repository configured
- [ ] All secrets added to GitHub
- [ ] Environments created (production, staging)
- [ ] Server provisioned and configured
- [ ] Initial deployment successful
- [ ] DNS configured
- [ ] SSL certificates installed
- [ ] Monitoring setup complete
- [ ] Backups configured
- [ ] Documentation reviewed
- [ ] Team trained on deployment process

---

**Congratulations!** Your Pizza Order Voice Agent platform is now deployed and running in production.

**Last Updated**: 2025-10-23
**Version**: 1.0.0
