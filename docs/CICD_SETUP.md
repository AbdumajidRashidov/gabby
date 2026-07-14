# CI/CD Setup Guide

This guide explains how to set up the complete CI/CD pipeline for the Pizza Order Voice Agent platform.

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [GitHub Secrets Configuration](#github-secrets-configuration)
- [Deployment Methods](#deployment-methods)
- [Environment Setup](#environment-setup)
- [Monitoring and Alerts](#monitoring-and-alerts)
- [Troubleshooting](#troubleshooting)

## Overview

The CI/CD pipeline is built with GitHub Actions and supports:

- ✅ Automated testing and linting
- ✅ Docker image building and pushing to GitHub Container Registry (GHCR)
- ✅ Multi-service deployment (backend, agent, dashboard, landing)
- ✅ Path-based change detection (only build what changed)
- ✅ Security scanning with Trivy
- ✅ Staging and production environments
- ✅ Manual deployment triggers
- ✅ Automated rollback capabilities

## Architecture

### Services

1. **Backend** - Node.js/Express API server
2. **Agent** - Python-based voice agent with LiveKit
3. **Dashboard** - React/Vite admin dashboard
4. **Landing** - Next.js landing page
5. **MongoDB** - Database
6. **Redis** - Cache and job queue

### Workflows

```
.github/workflows/
├── main-ci-cd.yml         # Main orchestrator with change detection
├── backend-ci-cd.yml      # Backend build/test/deploy
├── agent-ci-cd.yml        # Agent build/test/deploy
├── dashboard-ci-cd.yml    # Dashboard build/test/deploy
├── landing-ci-cd.yml      # Landing page build/test/deploy
└── manual-deploy.yml      # Manual deployment trigger
```

## Prerequisites

### Required Tools

- Docker & Docker Compose
- Git
- GitHub account with Actions enabled
- SSH access to deployment server (for SSH deployment method)

### Repository Setup

1. Enable GitHub Actions in your repository
2. Enable GitHub Container Registry (GHCR)
3. Set repository visibility for packages (public or private)

## GitHub Secrets Configuration

### Required Secrets

Navigate to **Settings → Secrets and variables → Actions** and add:

#### For All Deployment Methods

```bash
# MongoDB
MONGO_ROOT_USERNAME=admin
MONGO_ROOT_PASSWORD=<secure-password>

# Redis
REDIS_PASSWORD=<secure-password>

# Backend
JWT_SECRET=<minimum-32-character-secret>

# LiveKit Configuration
LIVEKIT_URL=wss://your-livekit-server.com
LIVEKIT_API_KEY=<your-api-key>
LIVEKIT_API_SECRET=<your-api-secret>
LIVEKIT_SIP_TRUNK=<your-sip-trunk-id>

# Telnyx
TELNYX_API_KEY=<your-api-key>
TELNYX_PUBLIC_KEY=<your-webhook-public-key>
TELNYX_PHONE_NUMBER=+1234567890
TELNYX_WEBHOOK_URL=https://your-domain.com/webhooks/telnyx/voice

# AI Services
GEMINI_API_KEY=<your-gemini-api-key>
DEEPGRAM_API_KEY=<your-deepgram-api-key>
CARTESIA_API_KEY=<your-cartesia-api-key>
```

#### For SSH Deployment

```bash
SSH_PRIVATE_KEY=<your-private-key>
SERVER_HOST=<your-server-ip-or-domain>
SERVER_USER=<your-ssh-username>
SERVER_PORT=22  # Optional, defaults to 22
```

#### For Kubernetes Deployment

```bash
KUBECONFIG=<base64-encoded-kubeconfig>
K8S_CLUSTER_NAME=<cluster-name>
K8S_NAMESPACE=pizza-order-prod
```

#### For AWS Deployment

```bash
AWS_ACCESS_KEY_ID=<your-access-key>
AWS_SECRET_ACCESS_KEY=<your-secret-key>
AWS_REGION=us-east-1
ECS_CLUSTER=pizza-order-cluster
ECS_SERVICE_BACKEND=backend-service
ECS_SERVICE_AGENT=agent-service
```

#### For Vercel Deployment (Landing Page)

```bash
VERCEL_TOKEN=<your-vercel-token>
VERCEL_ORG_ID=<your-org-id>
VERCEL_PROJECT_ID=<your-project-id>
```

### Repository Variables

Navigate to **Settings → Secrets and variables → Actions → Variables** and add:

```bash
# General
BACKEND_URL=https://api.yourdomain.com
DASHBOARD_URL=https://dashboard.yourdomain.com
LANDING_URL=https://yourdomain.com
GITHUB_REPOSITORY=your-username/pizza-order-voice-agent

# Deployment Configuration
DEPLOY_PATH=/opt/pizza-order
SSH_ENABLED=true
K8S_ENABLED=false
AWS_ECS_ENABLED=false
```

## Deployment Methods

### Method 1: SSH Deployment to VPS

Best for: Single server, VPS, or dedicated hosting

#### Server Setup

1. **Install Docker and Docker Compose**

```bash
# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

2. **Clone Repository**

```bash
sudo mkdir -p /opt/pizza-order
sudo chown $USER:$USER /opt/pizza-order
cd /opt/pizza-order
git clone <your-repo-url> .
```

3. **Setup Environment**

```bash
cp .env.production.example .env.production
nano .env.production  # Edit with your values
```

4. **Generate SSH Key for GitHub Actions**

```bash
ssh-keygen -t ed25519 -C "github-actions" -f ~/.ssh/github_actions
cat ~/.ssh/github_actions.pub >> ~/.ssh/authorized_keys
cat ~/.ssh/github_actions  # Copy this to GitHub Secrets as SSH_PRIVATE_KEY
```

5. **Initial Deployment**

```bash
./scripts/deploy.sh deploy
```

### Method 2: Kubernetes Deployment

Best for: Scalable, high-availability deployments

See [KUBERNETES_DEPLOYMENT.md](./KUBERNETES_DEPLOYMENT.md) for detailed instructions.

### Method 3: AWS ECS Deployment

Best for: AWS-native deployments with managed containers

See [AWS_DEPLOYMENT.md](./AWS_DEPLOYMENT.md) for detailed instructions.

### Method 4: Manual Deployment

Use the manual deployment workflow for on-demand deployments:

1. Go to **Actions** tab in GitHub
2. Select **Manual Deployment**
3. Click **Run workflow**
4. Choose environment (production/staging/development)
5. Choose service (all/backend/agent/dashboard/landing)
6. Optionally skip tests
7. Click **Run workflow**

## Environment Setup

### Production Environment

1. Create environment in GitHub:
   - Go to **Settings → Environments → New environment**
   - Name: `production`
   - Add protection rules (require approvals, restrict branches)

2. Add environment-specific secrets and variables

### Staging Environment

1. Create `docker-compose.staging.yml`:

```yaml
# Copy from docker-compose.prod.yml and modify as needed
version: '3.8'

services:
  # ... same as production but with staging configurations
```

2. Create environment in GitHub:
   - Name: `staging`
   - Configure deployment branch: `develop`

3. Create `.env.staging` file with staging-specific values

## Workflow Triggers

### Automatic Triggers

- **Push to `main`**: Builds and deploys to production
- **Push to `develop`**: Builds and deploys to staging
- **Pull Request**: Runs tests and builds (no deploy)

### Manual Triggers

Use the manual deployment workflow for:
- Emergency deployments
- Rollbacks
- Testing deployments
- Specific service deployments

## Monitoring and Alerts

### Health Checks

All services include health check endpoints:

- Backend: `http://localhost:3000/health`
- Dashboard: `http://localhost:8080/`
- Landing: `http://localhost:3001/`

### Deployment Verification

After deployment, the workflow automatically:
1. Waits for services to start
2. Checks health endpoints
3. Verifies container status
4. Sends notifications

### Setting Up Alerts

#### Slack Notifications

Add to your workflow:

```yaml
- name: Notify Slack
  if: always()
  uses: 8398a7/action-slack@v3
  with:
    status: ${{ job.status }}
    text: 'Deployment to production completed'
    webhook_url: ${{ secrets.SLACK_WEBHOOK }}
```

#### Discord Notifications

```yaml
- name: Discord notification
  uses: Ilshidur/action-discord@master
  env:
    DISCORD_WEBHOOK: ${{ secrets.DISCORD_WEBHOOK }}
  with:
    args: 'Deployment {{ EVENT_PAYLOAD.repository.full_name }} completed with status ${{ job.status }}'
```

## Monitoring Stack

For comprehensive monitoring, see [MONITORING_SETUP.md](./MONITORING_SETUP.md) which covers:

- Prometheus metrics collection
- Grafana dashboards
- Loki log aggregation
- AlertManager configuration
- Uptime monitoring

## Backup and Recovery

### Automated Backups

The deployment script automatically backs up:
- MongoDB data
- Redis data

Backups are stored in: `./backups/YYYYMMDD_HHMMSS/`

### Manual Backup

```bash
./scripts/deploy.sh backup
```

### Recovery

```bash
# Restore MongoDB
docker exec pizza-mongodb-prod mongorestore /backup/path

# Restore Redis
docker exec pizza-redis-prod redis-cli --rdb /backup/path/dump.rdb
```

### Rollback

```bash
# Automatic rollback on health check failure
./scripts/deploy.sh rollback

# Or manually
docker-compose -f docker-compose.prod.yml down
docker-compose -f docker-compose.prod.yml up -d
```

## Security Best Practices

1. **Secrets Management**
   - Never commit secrets to repository
   - Rotate secrets regularly
   - Use GitHub Secrets for sensitive data

2. **Image Security**
   - Security scanning runs on every build
   - Review Trivy scan results in Actions
   - Update base images regularly

3. **Network Security**
   - Use internal network for service communication
   - Expose only necessary ports
   - Configure firewall rules

4. **Access Control**
   - Use environment protection rules
   - Require reviews for production deployments
   - Limit who can trigger manual deployments

## Troubleshooting

### Build Failures

1. **Check Action logs**: Actions tab → Failed workflow → View logs
2. **Common issues**:
   - Missing dependencies: Check package.json/requirements.txt
   - TypeScript errors: Run `npm run build` locally
   - Docker build context: Check .dockerignore

### Deployment Failures

1. **Check deployment logs**:
```bash
./scripts/deploy.sh logs
```

2. **Check service status**:
```bash
./scripts/deploy.sh status
```

3. **Common issues**:
   - Port conflicts: Check if ports are already in use
   - Environment variables: Verify .env.production file
   - Network issues: Check Docker network configuration
   - Health check failures: Check service logs

### Registry Issues

If you can't pull images:

```bash
# Login to GHCR
echo $GITHUB_TOKEN | docker login ghcr.io -u USERNAME --password-stdin

# Make packages public (in GitHub):
# Package settings → Change visibility → Public
```

### SSH Connection Issues

```bash
# Test SSH connection
ssh -i ~/.ssh/github_actions user@server

# Check SSH key permissions
chmod 600 ~/.ssh/github_actions
```

## Performance Optimization

1. **Docker Layer Caching**
   - Workflows use BuildKit caching
   - Cached layers stored in GHCR

2. **Build Optimization**
   - Multi-stage builds reduce image size
   - .dockerignore excludes unnecessary files
   - Dependencies installed separately for better caching

3. **Deployment Speed**
   - Path-based change detection
   - Parallel service builds
   - Incremental deployments

## Maintenance

### Regular Tasks

- **Weekly**: Review security scan results
- **Monthly**: Update dependencies
- **Quarterly**: Review and rotate secrets
- **Annually**: Update CI/CD workflows

### Updates

To update the CI/CD pipeline:

1. Make changes to workflow files
2. Test on a feature branch first
3. Review changes in PR
4. Merge to main

## Support

For issues and questions:

1. Check workflow logs in GitHub Actions
2. Review this documentation
3. Check service logs: `./scripts/deploy.sh logs`
4. Open an issue in the repository

## Next Steps

1. ✅ Complete GitHub Secrets configuration
2. ✅ Set up your server or cloud infrastructure
3. ✅ Configure environment protection rules
4. ✅ Set up monitoring (see MONITORING_SETUP.md)
5. ✅ Perform initial deployment
6. ✅ Test health checks and rollback procedures
7. ✅ Configure alerting and notifications

---

**Last Updated**: 2025-10-23
**Version**: 1.0.0
