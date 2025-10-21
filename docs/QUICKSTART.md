# Quick Start Guide

## Setup in 5 Minutes

### Step 1: Configure Environment Variables

```bash
# Copy environment templates
cp backend/.env.example backend/.env
cp agent/.env.example agent/.env
```

Edit both files with your API keys.

### Step 2: Start the System

**Option A: Using Docker (Backend + Agent only)**
```bash
docker-compose up -d
```

Wait for services to be healthy:
```bash
docker-compose ps
```

**Option B: Manual Start (All components including Dashboard)**
```bash
# Terminal 1 - MongoDB
mongod

# Terminal 2 - Redis
redis-server

# Terminal 3 - Backend
cd backend
npm install
npm run dev

# Terminal 4 - Agent
cd agent
pip install -r requirements.txt
python main.py

# Terminal 5 - Dashboard
cd dashboard
npm install
npm run dev
```

### Step 3: Create Your First Shop

```bash
curl -X POST http://localhost:3000/api/shops \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Tonys Pizza",
    "phone": "+447700900123",
    "email": "tony@pizza.co.uk",
    "ownerMobile": "+447700900456",
    "deliveryAreas": ["SW1", "SW2", "W1"],
    "menu": [
      {"name": "Margherita", "sizes": {"Small": 8.99, "Medium": 11.99, "Large": 14.99}},
      {"name": "Pepperoni", "sizes": {"Small": 9.99, "Medium": 12.99, "Large": 15.99}},
      {"name": "Garlic Bread", "price": 3.99},
      {"name": "Coke", "price": 1.99}
    ]
  }'
```

Save the returned `apiKey`!

### Step 3b: Access the Dashboard

1. Open http://localhost:3001 in your browser
2. Login with your shop's API key
3. View real-time orders, analytics, and manage your menu

### Step 4: Configure Twilio

1. Log into Twilio Console
2. Buy a UK phone number
3. Create SIP Trunk in Elastic SIP Trunking
4. Set Voice Webhook:
   - URL: `https://your-domain.com/webhooks/voice`
   - Method: POST
5. Connect phone number to SIP trunk

### Step 5: Test It!

Call your Twilio number. The AI agent should:
1. Answer with a greeting
2. Take your pizza order
3. Ask for delivery or collection
4. Validate your postcode
5. Confirm the order
6. Give you an order number

## Monitoring

- **Management Dashboard**: http://localhost:3001 (React dashboard for order management)
- **API**: http://localhost:3000
- **Health Check**: http://localhost:3000/health
- **Queue Dashboard**: http://localhost:3000/admin/queues
- **Logs**: `docker-compose logs -f backend agent`

## Testing Without a Real Call

Use the API to simulate an order:

```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "shopId": "YOUR_SHOP_ID",
    "customerName": "Test Customer",
    "customerPhone": "+447700900999",
    "orderType": "delivery",
    "items": [
      {"name": "Margherita", "size": "Large", "quantity": 2, "price": 14.99}
    ],
    "total": 32.48,
    "address": {
      "line1": "123 High Street",
      "city": "London",
      "postcode": "SW1A 2AA"
    }
  }'
```

Check the queue dashboard to see the order being processed!

## Troubleshooting

**Services won't start?**
- Check Docker is running
- Verify ports 3000, 6379, 27017 are free
- Check `.env` files exist

**Can't create shop?**
- Check backend logs: `docker logs pizza-backend`
- Verify MongoDB is running: `docker ps`

**Agent not responding?**
- Check agent logs: `docker logs pizza-agent`
- Verify all API keys are set
- Check LiveKit connection

## Next Steps

1. Configure your printer in the shop settings
2. Test SMS notifications
3. Set up your production domain
4. Configure Twilio webhooks to production URL
5. Add more menu items
6. Customize the agent's personality in `agent/prompts.py`

## Production Deployment

Before going live:
- [ ] Set `NODE_ENV=production` in backend/.env
- [ ] Use production databases (MongoDB Atlas, Redis Cloud)
- [ ] Enable HTTPS on your domain
- [ ] Update Twilio webhooks to production URLs
- [ ] Test with real phone calls
- [ ] Monitor queue dashboard regularly

## Support

Issues? Check the main README.md or create a GitHub issue.
