# CI/CD Pipeline Documentation

This repository uses GitHub Actions for continuous integration and deployment across all services.

## Workflows Overview

### Individual Service Workflows

#### 1. Backend CI/CD (`backend-ci-cd.yml`)
- **Triggers**: Changes to `backend/**` directory
- **Jobs**:
  - Lint and Test: TypeScript compilation and Jest tests
  - Build and Push: Docker image to GitHub Container Registry
  - Deploy: Production deployment (configurable)
- **Environment Variables**: Node 20, Docker registry settings

#### 2. Agent CI/CD (`agent-ci-cd.yml`)
- **Triggers**: Changes to `agent/**` directory
- **Jobs**:
  - Lint and Test: Python linting (Black, Flake8) and pytest
  - Build and Push: Docker image to GitHub Container Registry
  - Deploy: Production deployment (configurable)
- **Environment Variables**: Python 3.11, Docker registry settings

#### 3. Dashboard CI/CD (`dashboard-ci-cd.yml`)
- **Triggers**: Changes to `dashboard/**` directory
- **Jobs**:
  - Lint, Build, Test: ESLint and Vite build
  - Build and Push Docker: Nginx-based production image
  - Deploy: Production deployment (configurable)
- **Environment Variables**: Node 20, Vite build settings

#### 4. Landing CI/CD (`landing-ci-cd.yml`)
- **Triggers**: Changes to `landing/**` directory
- **Jobs**:
  - Lint, Build, Test: Next.js build and validation
  - Build and Push Docker: Next.js standalone build
  - Deploy Vercel: Optional Vercel deployment
  - Deploy Custom: Custom server deployment
- **Environment Variables**: Node 20, Next.js settings

### Main Pipeline (`main-ci-cd.yml`)

Orchestrates all service workflows with:
- **Change Detection**: Only runs workflows for modified services
- **Parallel Execution**: Services build independently
- **Integration Tests**: Cross-service testing with MongoDB and Redis
- **Security Scanning**: Trivy vulnerability scanning
- **Notifications**: Status updates (configurable)

## Setup Instructions

### 1. GitHub Container Registry

The workflows automatically push Docker images to GitHub Container Registry (GHCR).

**Required**: No additional setup - uses `GITHUB_TOKEN` automatically.

Image naming format:
```
ghcr.io/YOUR_USERNAME/REPO_NAME/backend:latest
ghcr.io/YOUR_USERNAME/REPO_NAME/agent:latest
ghcr.io/YOUR_USERNAME/REPO_NAME/dashboard:latest
ghcr.io/YOUR_USERNAME/REPO_NAME/landing:latest
```

### 2. Environment Configuration

#### GitHub Environments

Create these environments in your repository settings:
- `production` - For main branch deployments

#### Required Secrets

Add these to your GitHub repository secrets (Settings > Secrets and variables > Actions):

**Backend & Agent**:
- `LIVEKIT_URL` - LiveKit server URL
- `LIVEKIT_API_KEY` - LiveKit API key
- `LIVEKIT_API_SECRET` - LiveKit API secret
- `TWILIO_ACCOUNT_SID` - Twilio account SID
- `TWILIO_AUTH_TOKEN` - Twilio auth token
- `TWILIO_PHONE_NUMBER` - Twilio phone number

**Agent-specific**:
- `GEMINI_API_KEY` - Google Gemini API key
- `DEEPGRAM_API_KEY` - Deepgram API key
- `CARTESIA_API_KEY` - Cartesia API key

**Deployment** (optional):
- `SSH_PRIVATE_KEY` - SSH key for server deployment
- `SERVER_HOST` - Production server hostname
- `SERVER_USER` - SSH username
- `VERCEL_TOKEN` - Vercel deployment token (for landing page)
- `VERCEL_ORG_ID` - Vercel organization ID
- `VERCEL_PROJECT_ID` - Vercel project ID

#### Environment Variables

Add these to your GitHub environment variables:
- `BACKEND_URL` - Production backend URL
- `AGENT_URL` - Production agent URL (if applicable)
- `DASHBOARD_URL` - Production dashboard URL
- `LANDING_URL` - Production landing page URL

### 3. Deployment Configuration

Each workflow has a `deploy` job that needs customization based on your infrastructure.

#### Option A: Docker Compose Deployment

```yaml
- name: Deploy to server
  run: |
    echo "${{ secrets.SSH_PRIVATE_KEY }}" > key.pem
    chmod 600 key.pem
    ssh -i key.pem ${{ secrets.SERVER_USER }}@${{ secrets.SERVER_HOST }} << 'EOF'
      cd /path/to/app
      docker-compose pull
      docker-compose up -d
    EOF
```

#### Option B: Kubernetes Deployment

```yaml
- name: Deploy to Kubernetes
  run: |
    kubectl set image deployment/backend backend=${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}:${{ github.sha }}
    kubectl rollout status deployment/backend
```

#### Option C: Cloud Provider (AWS ECS example)

```yaml
- name: Deploy to AWS ECS
  run: |
    aws ecs update-service --cluster production --service backend --force-new-deployment
```

### 4. Pull Request Checks

All workflows run on pull requests to validate:
- Code compilation
- Linting standards
- Test passage
- Security vulnerabilities

Merge protections can be configured to require:
- All checks passing
- Code review approval
- No security vulnerabilities

## Workflow Features

### Change Detection

The main pipeline uses path filters to only run workflows for modified services, saving CI/CD minutes.

### Caching

- **npm**: Dependencies cached per service
- **pip**: Python dependencies cached
- **Docker**: Layer caching using registry cache

### Parallel Execution

Services build independently for faster CI/CD:
- Backend and Agent can build simultaneously
- Frontend services (Dashboard, Landing) build in parallel
- Only integration tests require coordination

### Security

- **Trivy Scanning**: All code scanned for vulnerabilities
- **SARIF Upload**: Results visible in Security tab
- **Dependabot**: Automatic dependency updates (configure `.github/dependabot.yml`)

## Local Testing

### Test Individual Service Builds

```bash
# Backend
cd backend && docker build -t backend:test .

# Agent
cd agent && docker build -t agent:test .

# Dashboard
cd dashboard && docker build -t dashboard:test .

# Landing
cd landing && docker build -t landing:test .
```

### Test Full Stack

```bash
docker-compose up --build
```

## Monitoring

### Workflow Status

- View workflow runs: Actions tab
- Check deployment status: Environments section
- Security alerts: Security > Code scanning alerts

### Logs

Each job provides detailed logs:
- Build outputs
- Test results
- Deployment status
- Error messages

## Troubleshooting

### Build Failures

1. Check the specific job logs
2. Verify all secrets are configured
3. Ensure dependencies are up to date
4. Test locally with Docker

### Deployment Failures

1. Verify deployment secrets (SSH keys, etc.)
2. Check server connectivity
3. Validate environment variables
4. Review deployment script logs

### Image Pull Failures

1. Ensure GitHub token has package permissions
2. Verify image names and tags
3. Check Container Registry permissions

## Customization

### Adding New Services

1. Create new workflow file: `.github/workflows/SERVICE-ci-cd.yml`
2. Add to main pipeline change detection
3. Configure deployment steps
4. Add environment variables

### Modifying Deployment Targets

Update the `deploy` job in each service workflow with your specific deployment commands.

### Custom Notifications

Add notification steps to `main-ci-cd.yml`:

```yaml
- name: Send Slack notification
  uses: 8398a7/action-slack@v3
  with:
    status: ${{ job.status }}
    webhook_url: ${{ secrets.SLACK_WEBHOOK }}
```

## Best Practices

1. **Branch Protection**: Require PR reviews and passing checks
2. **Environment Secrets**: Use environment-specific secrets
3. **Rollback Plan**: Tag releases for easy rollback
4. **Monitoring**: Set up alerts for failed deployments
5. **Documentation**: Keep this README updated with changes

## Additional Resources

- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [Docker Best Practices](https://docs.docker.com/develop/dev-best-practices/)
- [GitHub Container Registry](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry)
