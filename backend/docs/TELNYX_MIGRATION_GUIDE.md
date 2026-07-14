> **SUPERSEDED (2026-07-14):** kept for history only — parts of this document contradict the current implementation. Follow [docs/TELNYX_SETUP_RUNBOOK.md](../../docs/TELNYX_SETUP_RUNBOOK.md) instead.

# 🚀 Telnyx Migration Guide
## Complete Guide to Migrating from Twilio to Telnyx

---

## 📋 Table of Contents
1. [Overview](#overview)
2. [Cost Savings](#cost-savings)
3. [Prerequisites](#prerequisites)
4. [Telnyx Account Setup](#telnyx-account-setup)
5. [LiveKit SIP Configuration](#livekit-sip-configuration)
6. [Backend Configuration](#backend-configuration)
7. [Testing](#testing)
8. [Deployment](#deployment)
9. [Troubleshooting](#troubleshooting)

---

## 🎯 Overview

This migration replaces **Twilio** with **Telnyx** for both Voice and SMS services, providing:
- ✅ **95% cost savings**
- ✅ **Better international coverage** (works in Uzbekistan!)
- ✅ **Native LiveKit integration**
- ✅ **No code changes to your AI agent!**

### What's Changing:
| Component | Before (Twilio) | After (Telnyx) |
|-----------|----------------|----------------|
| **Voice Provider** | Twilio SIP | Telnyx SIP |
| **SMS Provider** | Twilio API | Telnyx API |
| **Webhooks** | `/webhooks/voice` | `/webhooks/telnyx/voice` |
| **Agent Code** | ✅ No changes | ✅ No changes |

---

## 💰 Cost Savings

### Monthly Costs (1000 orders example):

| Service | Twilio | Telnyx | Savings |
|---------|--------|--------|---------|
| Voice (10 min/call) | £850 | £100-150 | **82%** |
| SMS (3 per order) | £1,350 | £7.50 | **99.4%** |
| Phone Number | £1 | £1 | 0% |
| **TOTAL** | **£2,201** | **£108.50** | **95%** |

**Annual Savings: £25,110!** 🎉

---

## ✅ Prerequisites

Before you begin, ensure you have:
- [x] Telnyx account (sign up at https://telnyx.com)
- [x] Credit card for Telnyx (prepaid system)
- [x] Access to your LiveKit dashboard
- [x] Public URL for webhooks (ngrok for testing, domain for production)
- [x] SSH access to your server

---

## 🔧 Telnyx Account Setup

### Step 1: Create Telnyx Account

1. Go to https://telnyx.com/sign-up
2. Fill in your details
3. Verify your email
4. Add payment method (prepaid, minimum £10)

### Step 2: Get API Key

1. Login to [Telnyx Portal](https://portal.telnyx.com)
2. Navigate to **API Keys** (left sidebar)
3. Click **Create API Key**
4. Name it: "Pizza Order System"
5. **Copy and save the key** (shown only once!)
   ```
   Example: KEY0123456789ABCDEFGH_yourtelnyxapikey
   ```

### Step 3: Buy Phone Number

#### For UK:
1. Go to **Numbers** → **Search & Buy**
2. Select **Country**: United Kingdom (+44)
3. Filter by capabilities:
   - ✅ Voice
   - ✅ SMS
4. Choose a number you like
5. Click **Buy Number**
6. **Save your number**: `+44XXXXXXXXXX`

#### For Uzbekistan:
1. Search for Uzbekistan (+998) numbers
2. If not available, contact Telnyx support
3. Alternative: Use international number with UZ coverage

---

## 🔗 LiveKit SIP Configuration

###Step 4: Get LiveKit SIP Endpoint

1. Login to [LiveKit Dashboard](https://cloud.livekit.io)
2. Go to **Settings** → **SIP**
3. Copy your **SIP URI**:
   ```
   Example: vjnxecm0tjk.sip.livekit.cloud
   ```

### Step 5: Create Telnyx SIP Connection

1. In Telnyx Portal, go to **Voice** → **SIP Connections**
2. Click **Create SIP Connection**
3. Configure as follows:

**General Settings:**
- **Connection Name**: `LiveKit Pizza Orders`
- **Connection Type**: `Credentials`

**Outbound Settings:**
- **FQDN**: `vjnxecm0tjk.sip.livekit.cloud` (your LiveKit SIP endpoint)
- **SIP Port**: `5060`
- **Transport**: `UDP` or `TCP`

**Inbound Settings:**
- **Destination Number Format**: `+E.164`
- **SIP Transport Protocol**: `UDP` (or `TCP`)
- **Authentication**: `Credentials`
  - Username: `pizza_orders` (any username)
  - Password: (generate strong password)

4. Click **Save**

### Step 6: Assign Phone Number to SIP Connection

1. Go to **Numbers** → **My Numbers**
2. Click on your purchased number
3. Under **Connection**, select `LiveKit Pizza Orders`
4. Click **Save**

---

## ⚙️ Backend Configuration

### Step 7: Install Dependencies

```bash
cd backend
npm install
# Note: Twilio has been removed from package.json
```

### Step 8: Update Environment Variables

1. Copy the example file:
   ```bash
   cp .env.telnyx.example .env
   ```

2. Edit `.env` with your values:
   ```bash
   # Telnyx Configuration
   TELNYX_API_KEY=KEY0123456789ABCDEFGH_yourtelnyxapikey
   TELNYX_PUBLIC_KEY=your_public_key_here  # Optional
   TELNYX_PHONE_NUMBER=+44XXXXXXXXXX
   TELNYX_WEBHOOK_URL=https://yourdomain.com/webhooks/telnyx

   # LiveKit (keep existing values)
   LIVEKIT_URL=wss://your-livekit-server.livekit.cloud
   LIVEKIT_API_KEY=your_existing_key
   LIVEKIT_API_SECRET=your_existing_secret
   LIVEKIT_SIP_TRUNK=vjnxecm0tjk.sip.livekit.cloud

   # Database (keep existing values)
   MONGODB_URI=mongodb://mongodb:27017/pizza_orders
   REDIS_URL=redis://redis:6379

   # Application
   NODE_ENV=development
   PORT=3000
   DASHBOARD_URL=http://localhost:3001
   LOG_LEVEL=info
   ```

3. **Remove old Twilio variables** (if they exist):
   ```bash
   # DELETE these lines:
   TWILIO_ACCOUNT_SID=...
   TWILIO_AUTH_TOKEN=...
   TWILIO_PHONE_NUMBER=...
   ```

### Step 9: Configure Webhooks in Telnyx

1. In Telnyx Portal, go to **Messaging** → **Programmable Messaging**
2. Find your phone number
3. Set **Webhook URL**: `https://yourdomain.com/webhooks/telnyx/sms`
4. Set **Method**: `POST`
5. Enable **Send Webhooks**

6. For Voice webhooks:
   - Go to your SIP Connection settings
   - Set **Webhook URL**: `https://yourdomain.com/webhooks/telnyx/voice`
   - **Method**: `POST`

---

## 🧪 Testing

### Step 10: Local Testing with ngrok

If testing locally:

1. Install ngrok:
   ```bash
   npm install -g ngrok
   ```

2. Start your backend:
   ```bash
   npm run dev
   ```

3. In another terminal, expose it:
   ```bash
   ngrok http 3000
   ```

4. Copy the ngrok URL:
   ```
   Example: https://abc123.ngrok.io
   ```

5. Update Telnyx webhooks:
   - Voice: `https://abc123.ngrok.io/webhooks/telnyx/voice`
   - SMS: `https://abc123.ngrok.io/webhooks/telnyx/sms`

### Step 11: Test Voice Calls

1. Call your Telnyx number from your mobile phone
2. Check backend logs:
   ```bash
   docker logs -f pizza-backend
   # Or if running locally:
   # Check terminal output
   ```
3. You should see:
   ```
   ✅ Telnyx voice webhook received
   ✅ LiveKit room created
   ✅ Call transferred to LiveKit
   ```
4. Your AI agent should answer and take the order!

### Step 12: Test SMS

1. Create a test order (via dashboard or API)
2. Check logs for:
   ```
   ✅ SMS sent via Telnyx
   ✅ Message ID: ...
   ```
3. Verify SMS received on customer phone

---

## 🚀 Deployment

### Step 13: Production Deployment

1. **Update production environment**:
   ```bash
   # SSH to your production server
   ssh user@yourserver.com

   cd /path/to/pizza-order-agent

   # Update .env with production Telnyx credentials
   nano backend/.env
   ```

2. **Rebuild containers**:
   ```bash
   docker-compose down
   docker-compose build backend
   docker-compose up -d
   ```

3. **Verify services**:
   ```bash
   docker-compose ps
   docker logs -f pizza-backend
   ```

4. **Update Telnyx webhooks** with production URL:
   - Voice: `https://yourdomain.com/webhooks/telnyx/voice`
   - SMS: `https://yourdomain.com/webhooks/telnyx/sms`

### Step 14: DNS and SSL

Ensure your domain has:
- ✅ SSL certificate (Let's Encrypt)
- ✅ Public DNS record pointing to your server
- ✅ Firewall allows incoming HTTPS (port 443)

---

## 🔍 Troubleshooting

### Issue: Calls not coming through

**Check:**
1. Telnyx SIP connection is active
2. Phone number is assigned to SIP connection
3. Webhook URL is publicly accessible
4. LiveKit SIP trunk is correct in `.env`

**Debug:**
```bash
# Test webhook manually
curl -X POST https://yourdomain.com/webhooks/telnyx/voice \
  -H "Content-Type: application/json" \
  -d '{"data":{"event_type":"call.initiated"}}'
```

### Issue: SMS not sending

**Check:**
1. `TELNYX_API_KEY` is correct
2. `TELNYX_PHONE_NUMBER` matches your Telnyx number
3. Phone number has SMS capability enabled

**Debug:**
```bash
# Check Telnyx API connectivity
curl -X GET https://api.telnyx.com/v2/phone_numbers \
  -H "Authorization: Bearer YOUR_TELNYX_API_KEY"
```

### Issue: "Shop not found" error

**Check:**
1. Shop phone number in database matches Telnyx number:
   ```bash
   # MongoDB
   docker exec -it pizza-mongodb mongosh pizza_orders
   db.shops.find({}, {name: 1, phone: 1})
   ```
2. Update if needed:
   ```javascript
   db.shops.updateOne(
     {_id: ObjectId("YOUR_SHOP_ID")},
     {$set: {phone: "+44XXXXXXXXXX"}}
   )
   ```

### Issue: LiveKit room not created

**Check:**
1. LiveKit credentials in `.env`
2. LiveKit server is running
3. Check logs for specific error

**Debug:**
```bash
# Test LiveKit connection
curl https://your-livekit-server.livekit.cloud/
```

---

## 📊 Monitoring

### View Call Logs

```bash
# Real-time logs
docker logs -f pizza-backend | grep -i telnyx

# Last 100 lines
docker logs --tail 100 pizza-backend
```

### Check Telnyx Portal

1. Go to **Reports** → **Call Detail Records**
2. View all calls, durations, costs
3. Monitor SMS delivery status

### Monitor Costs

1. Telnyx Portal → **Billing** → **Usage**
2. Set up balance alerts
3. View detailed cost breakdown

---

## ✅ Migration Checklist

- [ ] Created Telnyx account
- [ ] Got API key
- [ ] Purchased UK/UZ phone number
- [ ] Configured Telnyx SIP connection to LiveKit
- [ ] Assigned phone number to SIP connection
- [ ] Updated `.env` file
- [ ] Removed Twilio credentials
- [ ] Set up webhooks in Telnyx
- [ ] Tested voice calls locally
- [ ] Tested SMS locally
- [ ] Deployed to production
- [ ] Updated production webhooks
- [ ] Verified calls work in production
- [ ] Verified SMS work in production
- [ ] Set up monitoring/alerts

---

## 🎉 Success!

You've successfully migrated to Telnyx! You should now be seeing:
- ✅ 95% cost savings
- ✅ Calls working perfectly
- ✅ SMS delivered successfully
- ✅ Same great AI agent experience

---

## 📞 Support

**Telnyx Support:**
- Portal: https://portal.telnyx.com/support
- Email: support@telnyx.com
- Phone: Available in portal

**LiveKit Docs:**
- https://docs.livekit.io/sip/

**Issues with this migration:**
- Check backend logs first
- Review this guide
- Contact your development team

---

**Congratulations! You're now saving thousands per year! 🎊**
