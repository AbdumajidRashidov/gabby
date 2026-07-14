# GitHub Secrets Configuration Guide

Complete guide to setting up GitHub Secrets and Variables for CI/CD pipeline.

## Quick Setup Checklist

- [ ] Repository Secrets configured
- [ ] Environment Secrets configured (production, staging)
- [ ] Repository Variables configured
- [ ] GitHub Container Registry enabled
- [ ] Package visibility set (public/private)
- [ ] Environment protection rules enabled

## Repository Secrets

**Location**: Settings → Secrets and variables → Actions → Repository secrets

These secrets are available to all workflows and environments.

### Essential Secrets

#### Database & Cache

```bash
# MongoDB Authentication
MONGO_ROOT_USERNAME
# Value: admin (or your preferred admin username)

MONGO_ROOT_PASSWORD
# Value: Generate strong password (32+ characters)
# Example: openssl rand -base64 32

REDIS_PASSWORD
# Value: Generate strong password (32+ characters)
# Example: openssl rand -base64 32
```

#### Backend Security

```bash
JWT_SECRET
# Value: Generate random string (minimum 32 characters)
# Example: openssl rand -base64 48
# Used for: JWT token signing
```

#### LiveKit Configuration

```bash
LIVEKIT_URL
# Value: wss://your-livekit-server.com
# Get from: LiveKit Cloud dashboard or self-hosted instance

LIVEKIT_API_KEY
# Value: Your LiveKit API key
# Get from: LiveKit Cloud dashboard → Settings → API Keys

LIVEKIT_API_SECRET
# Value: Your LiveKit API secret
# Get from: LiveKit Cloud dashboard → Settings → API Keys

LIVEKIT_SIP_TRUNK
# Value: Your SIP trunk ID
# Get from: LiveKit Cloud dashboard → SIP Configuration
```

#### Telnyx Configuration

```bash
TELNYX_API_KEY
# Value: Your Telnyx API key
# Get from: Telnyx Portal → Account Settings → API Keys

TELNYX_PUBLIC_KEY
# Value: Your Telnyx webhook signature public key (Ed25519)
# Get from: Telnyx Portal → Account Settings → Public Key

TELNYX_PHONE_NUMBER
# Value: +1234567890 (E.164 format)
# Get from: Telnyx Portal → Numbers → My Numbers

TELNYX_WEBHOOK_URL
# Value: https://your-domain.com/webhooks/telnyx/voice
# The per-call webhook override sent to Telnyx on answer/transfer
```

#### AI Service API Keys

```bash
GEMINI_API_KEY
# Value: Your Google Gemini API key
# Get from: Google AI Studio → API Keys
# URL: https://makersuite.google.com/app/apikey

DEEPGRAM_API_KEY
# Value: Your Deepgram API key
# Get from: Deepgram Console → API Keys
# URL: https://console.deepgram.com/

CARTESIA_API_KEY
# Value: Your Cartesia API key
# Get from: Cartesia Console → API Keys
```

### Deployment Secrets (Choose Based on Method)

#### Option A: SSH Deployment

```bash
SSH_PRIVATE_KEY
# Value: Your private SSH key (entire key including headers)
# Generate with: ssh-keygen -t ed25519 -C "github-actions"
# Example format:
# -----BEGIN OPENSSH PRIVATE KEY-----
# b3BlbnNzaC1rZXktdjEAAAAABG5vbmUAAAAEbm9uZQAAAAAAAAABAAAAMwAAAAtzc2gtZW
# ...
# -----END OPENSSH PRIVATE KEY-----

SERVER_HOST
# Value: Your server IP or domain
# Example: 123.45.67.89 or deploy.yourdomain.com

SERVER_USER
# Value: SSH username
# Example: ubuntu, root, deploy

SERVER_PORT
# Value: SSH port (optional, defaults to 22)
# Example: 22 or custom port like 2222
```

#### Option B: Kubernetes Deployment

```bash
KUBECONFIG
# Value: Base64 encoded kubeconfig file
# Generate with: cat ~/.kube/config | base64
# Or for specific context: kubectl config view --minify --flatten | base64

K8S_CLUSTER_NAME
# Value: Your cluster name
# Example: pizza-order-production

K8S_NAMESPACE
# Value: Kubernetes namespace
# Example: pizza-order-prod
```

#### Option C: AWS ECS Deployment

```bash
AWS_ACCESS_KEY_ID
# Value: Your AWS access key
# Get from: AWS Console → IAM → Users → Security Credentials

AWS_SECRET_ACCESS_KEY
# Value: Your AWS secret key
# Get from: AWS Console → IAM → Users → Security Credentials

AWS_REGION
# Value: AWS region
# Example: us-east-1, eu-west-1, ap-south-1

ECS_CLUSTER
# Value: ECS cluster name
# Example: pizza-order-cluster

ECS_SERVICE_BACKEND
# Value: Backend service name
# Example: backend-service

ECS_SERVICE_AGENT
# Value: Agent service name
# Example: agent-service
```

#### Option D: Vercel Deployment (Landing Page)

```bash
VERCEL_TOKEN
# Value: Your Vercel authentication token
# Get from: Vercel Dashboard → Settings → Tokens
# URL: https://vercel.com/account/tokens

VERCEL_ORG_ID
# Value: Your Vercel organization ID
# Get from: Vercel Dashboard → Settings → General
# Or run: vercel whoami

VERCEL_PROJECT_ID
# Value: Your Vercel project ID
# Get from: Project Settings → General
# Or from .vercel/project.json
```

### Optional Notification Secrets

```bash
SLACK_WEBHOOK
# Value: Slack incoming webhook URL
# Get from: Slack → Apps → Incoming Webhooks
# Example: https://hooks.slack.com/services/T00000000/B00000000/XXXXXXXXXXXXXXXXXXXX

DISCORD_WEBHOOK
# Value: Discord webhook URL
# Get from: Discord Server Settings → Integrations → Webhooks
# Example: https://discord.com/api/webhooks/123456789/abcdefghijk
```

## Repository Variables

**Location**: Settings → Secrets and variables → Actions → Variables

These are non-sensitive configuration values.

```bash
GITHUB_REPOSITORY
# Value: your-username/pizza-order-voice-agent
# Example: johndoe/pizza-order-voice-agent

BACKEND_URL
# Value: Your backend API URL
# Example: https://api.yourdomain.com

DASHBOARD_URL
# Value: Your dashboard URL
# Example: https://dashboard.yourdomain.com

LANDING_URL
# Value: Your landing page URL
# Example: https://yourdomain.com

DEPLOY_PATH
# Value: Deployment path on server
# Example: /opt/pizza-order

SSH_ENABLED
# Value: true or false
# Enable SSH deployment method

K8S_ENABLED
# Value: true or false
# Enable Kubernetes deployment method

AWS_ECS_ENABLED
# Value: true or false
# Enable AWS ECS deployment method
```

## Environment Secrets

Configure environment-specific secrets for production and staging.

**Location**: Settings → Environments → [Environment Name] → Environment secrets

### Production Environment

1. Create environment: **production**
2. Add protection rules:
   - ✅ Required reviewers (1-6 reviewers)
   - ✅ Wait timer (optional, 0-43200 minutes)
   - ✅ Deployment branches: Only main branch

3. Add environment-specific variables:
```bash
# Production-specific URLs
BACKEND_URL=https://api.yourdomain.com
DASHBOARD_URL=https://dashboard.yourdomain.com
LANDING_URL=https://yourdomain.com
AGENT_URL=https://agent.yourdomain.com
```

### Staging Environment

1. Create environment: **staging**
2. Add protection rules:
   - ✅ Deployment branches: Only develop branch

3. Add environment-specific variables:
```bash
# Staging-specific URLs
BACKEND_URL=https://staging-api.yourdomain.com
DASHBOARD_URL=https://staging-dashboard.yourdomain.com
LANDING_URL=https://staging.yourdomain.com
AGENT_URL=https://staging-agent.yourdomain.com
```

## GitHub Container Registry Setup

### Enable GHCR

1. **Generate Personal Access Token**
   - Go to: Settings → Developer settings → Personal access tokens → Tokens (classic)
   - Click: Generate new token (classic)
   - Name: `GHCR_TOKEN`
   - Scopes:
     - ✅ `write:packages`
     - ✅ `delete:packages`
     - ✅ `repo`
   - Generate and copy token

2. **Add Token to Secrets**
   - Repository Settings → Secrets → New repository secret
   - Name: `GHCR_TOKEN`
   - Value: [paste token]

3. **Configure Package Visibility**
   - After first build, packages appear in repository
   - Go to: Package settings → Danger Zone → Change visibility
   - Choose: Public (for open source) or Private

## Security Best Practices

### Secret Generation

```bash
# Generate strong passwords
openssl rand -base64 32

# Generate JWT secret
openssl rand -hex 64

# Generate SSH key for deployment
ssh-keygen -t ed25519 -C "github-actions-deploy" -f ./deploy_key
```

### Secret Rotation

**Recommended Schedule**:
- Database passwords: Every 90 days
- JWT secrets: Every 180 days
- API keys: Check with provider recommendations
- SSH keys: Every 365 days

**Rotation Process**:
1. Generate new secret
2. Update in GitHub Secrets
3. Update on deployment servers
4. Update in running services
5. Verify all services working
6. Revoke old secret

### Access Control

1. **Limit Repository Access**
   - Only give write access to trusted collaborators
   - Use branch protection rules

2. **Environment Protection**
   - Require reviews for production
   - Limit who can approve deployments
   - Use wait timers for additional safety

3. **Audit Logs**
   - Regularly review Actions logs
   - Monitor secret usage
   - Check for unauthorized access attempts

## Verification

### Test Secrets Configuration

1. **Run Test Workflow**
   ```bash
   # Create .github/workflows/test-secrets.yml
   # (provided separately)
   ```

2. **Check Workflow Output**
   - Go to Actions tab
   - Run "Test Secrets" workflow
   - Verify all secrets are accessible (without displaying values)

3. **Manual Verification**
   ```bash
   # SSH to your server
   ssh -i deploy_key user@server

   # Check environment variables
   cd /opt/pizza-order
   cat .env.production
   ```

## Common Issues

### Issue: Secret Not Found

**Error**: `Secret XXXX not found`

**Solution**:
1. Check secret name spelling (case-sensitive)
2. Verify secret is in correct location (repo vs environment)
3. Check environment name matches workflow

### Issue: Invalid SSH Key

**Error**: `Permission denied (publickey)`

**Solutions**:
1. Ensure entire key is copied (including headers)
2. Check key format (no line breaks in middle)
3. Verify public key is in server's `~/.ssh/authorized_keys`

### Issue: Docker Login Failed

**Error**: `denied: permission_denied`

**Solutions**:
1. Verify GITHUB_TOKEN has package permissions
2. Check package visibility settings
3. Ensure repository name is correct in IMAGE_NAME

## Secrets Template

Create a file `secrets-template.env` (DO NOT COMMIT):

```bash
# Copy this template and fill in values
# Add each secret to GitHub manually

# Database
MONGO_ROOT_USERNAME=
MONGO_ROOT_PASSWORD=
REDIS_PASSWORD=

# Backend
JWT_SECRET=

# LiveKit
LIVEKIT_URL=
LIVEKIT_API_KEY=
LIVEKIT_API_SECRET=
LIVEKIT_SIP_TRUNK=

# Telnyx
TELNYX_API_KEY=
TELNYX_PUBLIC_KEY=
TELNYX_PHONE_NUMBER=
TELNYX_WEBHOOK_URL=

# AI Services
GEMINI_API_KEY=
DEEPGRAM_API_KEY=
CARTESIA_API_KEY=

# Deployment (choose your method)
# SSH
SSH_PRIVATE_KEY=
SERVER_HOST=
SERVER_USER=

# OR Kubernetes
KUBECONFIG=
K8S_CLUSTER_NAME=
K8S_NAMESPACE=

# OR AWS
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_REGION=
ECS_CLUSTER=
```

## Next Steps

After configuring secrets:

1. ✅ Verify all secrets are added
2. ✅ Test with manual deployment workflow
3. ✅ Monitor first deployment closely
4. ✅ Set up monitoring and alerts
5. ✅ Document any custom secrets
6. ✅ Schedule secret rotation reminders

## Support

If you encounter issues:
1. Check GitHub Actions logs
2. Verify secret names match workflow file
3. Test secrets locally first (when possible)
4. Review GitHub Actions documentation

---

**Last Updated**: 2025-10-23
**Version**: 1.0.0
