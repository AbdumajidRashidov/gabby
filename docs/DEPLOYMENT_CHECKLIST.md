# Deployment Checklist

## Pre-Deployment Setup

### 1. API Keys & Accounts
- [ ] LiveKit account created (https://livekit.io)
  - [ ] API Key obtained
  - [ ] API Secret obtained
  - [ ] SIP Trunk configured
- [ ] Google AI Studio account (https://makersuite.google.com)
  - [ ] Gemini API key obtained
- [ ] Deepgram account (https://deepgram.com)
  - [ ] API key obtained
  - [ ] British English model confirmed
- [ ] Cartesia account (https://cartesia.ai)
  - [ ] API key obtained
  - [ ] British voice ID verified
- [ ] Telnyx account (https://telnyx.com)
  - [ ] API Key noted
  - [ ] Public Key (webhook signature verification) obtained
  - [ ] UK phone number purchased
  - [ ] SIP Connection created
  - [ ] Phone connected to SIP Connection

### 2. Infrastructure
- [ ] Production domain registered
- [ ] SSL certificate configured
- [ ] MongoDB production database
  - [ ] MongoDB Atlas cluster created OR
  - [ ] Self-hosted MongoDB secured
  - [ ] Connection string obtained
- [ ] Redis production instance
  - [ ] Redis Cloud instance created OR
  - [ ] Self-hosted Redis secured
  - [ ] Connection string obtained
- [ ] Server/hosting provisioned
  - [ ] Docker installed
  - [ ] Docker Compose installed
  - [ ] Ports open: 3000, 443

### 3. Configuration Files
- [ ] `backend/.env` configured with production values
- [ ] `agent/.env` configured with production values
- [ ] `dashboard/.env` configured with production values
- [ ] `docker-compose.yml` reviewed for production
- [ ] `.gitignore` preventing secret commits

## Deployment Steps

### 1. Server Setup
```bash
# SSH into server
ssh user@your-server.com

# Clone repository
git clone <your-repo-url>
cd pizza-order-agent

# Create .env files
cp backend/.env.example backend/.env
cp agent/.env.example agent/.env
cp dashboard/.env.example dashboard/.env

# Edit .env files with production values
nano backend/.env
nano agent/.env
nano dashboard/.env
```

### 2. Environment Variables
**backend/.env:**
- [ ] `NODE_ENV=production`
- [ ] `MONGODB_URI` = production MongoDB URL
- [ ] `REDIS_URL` = production Redis URL
- [ ] `LIVEKIT_URL` = production LiveKit URL
- [ ] `LIVEKIT_API_KEY` = your key
- [ ] `LIVEKIT_API_SECRET` = your secret
- [ ] `LIVEKIT_SIP_TRUNK` = your trunk ID
- [ ] `TELNYX_API_KEY` = your API key
- [ ] `TELNYX_PUBLIC_KEY` = your webhook signature public key
- [ ] `TELNYX_PHONE_NUMBER` = your UK number
- [ ] `TELNYX_WEBHOOK_URL` = `https://your-domain.com/webhooks/telnyx/voice`
- [ ] `LOG_LEVEL=warn` or `info`

**agent/.env:**
- [ ] `LIVEKIT_URL` = production LiveKit URL
- [ ] `LIVEKIT_API_KEY` = your key
- [ ] `LIVEKIT_API_SECRET` = your secret
- [ ] `GEMINI_API_KEY` = your key
- [ ] `DEEPGRAM_API_KEY` = your key
- [ ] `CARTESIA_API_KEY` = your key
- [ ] `BACKEND_URL=http://backend:3000` (or production URL)
- [ ] `REDIS_URL` = production Redis URL
- [ ] `LOG_LEVEL=INFO`

**dashboard/.env:**
- [ ] `VITE_API_BASE_URL` = production API URL (https://your-domain.com)
- [ ] `VITE_WS_URL` = production WebSocket URL (wss://your-domain.com)

### 3. Build and Start

**Option A: Docker (Backend + Agent only)**
```bash
# Build containers
docker-compose build

# Start services
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f
```

**Option B: Build Dashboard Separately**
```bash
# Build dashboard for production
cd dashboard
npm install
npm run build

# Serve with nginx, Vercel, or Netlify
# Upload the dist/ folder to your hosting platform
```

### 4. Database Initialization
```bash
# No migration needed - Mongoose creates collections automatically
# Verify connection
docker-compose logs backend | grep "MongoDB connected"
```

### 5. Create First Shop
```bash
curl -X POST https://your-domain.com/api/shops \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Your Pizza Shop",
    "phone": "+44XXXXXXXXXX",
    "email": "owner@yourshop.com",
    "ownerMobile": "+44XXXXXXXXXX",
    "deliveryAreas": ["SW1", "SW2"],
    "menu": [...],
    "settings": {
      "minimumDeliveryOrder": 10.00,
      "deliveryFee": 2.50,
      "estimatedDeliveryTime": 45,
      "estimatedCollectionTime": 20
    }
  }'
```
- [ ] Shop created successfully
- [ ] API key saved securely

### 6. Configure Telnyx Webhooks
In the Telnyx portal (see [Telnyx Setup Runbook](TELNYX_SETUP_RUNBOOK.md) for full detail):
- [ ] Navigate to your UK phone number's Call Control application
- [ ] Set Webhook URL:
  - URL: `https://your-domain.com/webhooks/telnyx/voice`
  - Method: POST
- [ ] Save changes

### 7. Configure Printer (Optional)
If using network printer:
- [ ] Printer IP address accessible from server
- [ ] Test connection: `telnet <printer-ip> <port>`
- [ ] Update shop with printer config:
```bash
curl -X PATCH https://your-domain.com/api/shops/<shop-id> \
  -H "Authorization: Bearer <api-key>" \
  -H "Content-Type: application/json" \
  -d '{
    "printerConfig": {
      "type": "network",
      "host": "192.168.1.100",
      "port": 9100
    }
  }'
```

## Testing

### 1. Health Checks
- [ ] API health: `curl https://your-domain.com/health`
- [ ] Dashboard accessible: `https://your-domain.com` (or dashboard URL)
- [ ] MongoDB status: Check health response
- [ ] Redis status: Check health response

### 2. Test Order (Without Call)
```bash
curl -X POST https://your-domain.com/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "shopId": "<shop-id>",
    "customerName": "Test Customer",
    "customerPhone": "+447700900999",
    "orderType": "delivery",
    "items": [
      {"name": "Margherita", "size": "Large", "quantity": 1, "price": 14.99}
    ],
    "total": 17.49,
    "address": {
      "line1": "123 Test St",
      "city": "London",
      "postcode": "SW1A 2AA"
    }
  }'
```
- [ ] Order created (201 status)
- [ ] Order appears in Management Dashboard
- [ ] Check Bull Board: `https://your-domain.com/admin/queues`
- [ ] Verify jobs processed
- [ ] Check SMS received (if configured)
- [ ] Check printer output (if configured)

### 3. Test Phone Call
- [ ] Call Telnyx number
- [ ] Agent answers with shop name
- [ ] Can place an order
- [ ] Postcode validation works
- [ ] Order confirmation received
- [ ] SMS confirmation received
- [ ] Order appears in database
- [ ] Printer prints receipt (if configured)

### 4. Test All Conversation Paths
- [ ] Delivery order with valid postcode
- [ ] Delivery order with invalid postcode → collection fallback
- [ ] Collection order
- [ ] Order with special instructions
- [ ] Multiple items with different sizes
- [ ] Upsell suggestions appear
- [ ] Deal application (Tuesday 2-for-1)
- [ ] Collection discount applied
- [ ] Error recovery (say gibberish, agent asks to repeat)
- [ ] Transfer to human (after 3 failed attempts)

## Monitoring Setup

### 1. Logging
- [ ] Winston logs writing to files
- [ ] Log rotation configured
- [ ] Error alerts set up (optional: Sentry, Datadog)

### 2. Queue Monitoring
- [ ] Bull Board accessible: `/admin/queues`
- [ ] Failed jobs visible
- [ ] Retry logic working

### 3. Database Backups
- [ ] MongoDB automated backups enabled
- [ ] Backup restore tested

### 4. Uptime Monitoring
- [ ] Health endpoint monitored (UptimeRobot, Pingdom, etc.)
- [ ] Alerts configured for downtime

## Security Hardening

### 1. API Security
- [ ] API keys generated securely (crypto.randomBytes)
- [ ] API keys never logged
- [ ] HTTPS enforced (no HTTP)
- [ ] Helmet middleware enabled
- [ ] CORS configured for specific origins (not *)

### 2. Database Security
- [ ] MongoDB authentication enabled
- [ ] MongoDB only accessible from app server
- [ ] Redis password set
- [ ] Redis only accessible from app server

### 3. Server Security
- [ ] Firewall configured
- [ ] SSH key-only authentication
- [ ] Automatic security updates enabled
- [ ] Docker containers running as non-root

### 4. Secrets Management
- [ ] `.env` files not in git
- [ ] Environment variables not logged
- [ ] API keys rotated regularly

## Performance Optimization

- [ ] MongoDB indexes verified
  - [ ] Shop: phone, apiKey
  - [ ] Order: shopId, orderNumber, status
  - [ ] CallLog: callSid, shopId
- [ ] Redis connection pooling
- [ ] Docker resource limits set
- [ ] Log levels appropriate for production

## Cost Monitoring

- [ ] Telnyx usage alerts set
- [ ] API usage tracking (Gemini, Deepgram, Cartesia)
- [ ] Monthly cost review scheduled

## Maintenance Plan

### Daily
- [ ] Check Bull Board for failed jobs
- [ ] Review error logs

### Weekly
- [ ] Monitor API costs
- [ ] Check disk space
- [ ] Review call success rate

### Monthly
- [ ] Rotate API keys (if policy requires)
- [ ] Review and optimize prompts
- [ ] Update dependencies
- [ ] Database backup verification

## Rollback Plan

If something goes wrong:

1. Stop services: `docker-compose down`
2. Check logs: `docker-compose logs`
3. Fix issues in code/config
4. Rebuild: `docker-compose build`
5. Restart: `docker-compose up -d`

Keep previous Docker images:
```bash
docker tag pizza-order-backend:latest pizza-order-backend:v1-backup
docker tag pizza-order-agent:latest pizza-order-agent:v1-backup
```

## Support Contacts

- [ ] LiveKit support: support@livekit.io
- [ ] Telnyx support: https://support.telnyx.com
- [ ] Deepgram support: support@deepgram.com
- [ ] Internal escalation contacts documented

## Sign-Off

- [ ] All checklist items completed
- [ ] Test calls successful
- [ ] Orders flowing through system
- [ ] Dashboard displaying orders in real-time
- [ ] SMS notifications working
- [ ] Printer integration tested (if applicable)
- [ ] Monitoring in place
- [ ] Team trained on system and dashboard

**Deployed by**: _______________
**Date**: _______________
**Production URL**: _______________
**Shop ID**: _______________
**API Key**: _______________ (stored securely)

---

## Quick Commands Reference

```bash
# View all logs
docker-compose logs -f

# View specific service
docker-compose logs -f backend

# Restart service
docker-compose restart backend

# Check service status
docker-compose ps

# Enter container shell
docker exec -it pizza-backend sh

# View MongoDB data
docker exec -it pizza-mongodb mongosh pizza_orders

# View Redis data
docker exec -it pizza-redis redis-cli

# Stop all services
docker-compose down

# Start all services
docker-compose up -d

# Rebuild after code changes
docker-compose build && docker-compose up -d
```

## Emergency Procedures

### Agent Not Responding
1. Check agent logs: `docker logs pizza-agent`
2. Verify LiveKit connection
3. Check API keys
4. Restart agent: `docker-compose restart agent`

### Orders Not Saving
1. Check backend logs: `docker logs pizza-backend`
2. Verify MongoDB connection
3. Check database status in /health endpoint
4. Restart backend: `docker-compose restart backend`

### SMS Not Sending
1. Check Telnyx account balance
2. Verify Telnyx credentials
3. Check smsQueue in Bull Board
4. Review backend logs for Telnyx errors

### Printer Not Working
1. Test printer network connectivity
2. Check printer power and paper
3. Review printQueue in Bull Board
4. Verify printer config in shop settings
