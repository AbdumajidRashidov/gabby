# Pizza Order Voice Agent System

A production-ready AI voice agent system for UK pizza shops that handles incoming phone calls, takes orders naturally in British English, validates delivery addresses, and integrates with kitchen printers and SMS notifications.

## 📚 Documentation

- **[Quick Start Guide](docs/QUICKSTART.md)** - Get started in 5 minutes
- **[Deployment Checklist](docs/DEPLOYMENT_CHECKLIST.md)** - Production deployment guide
- **[Project Summary](docs/PROJECT_SUMMARY.md)** - Technical specifications
- **[Start Here](docs/START_HERE.txt)** - Welcome and overview

## Features

### Voice Agent System
- **AI Voice Agent**: Natural conversation using Google Gemini 2.5 Flash
- **British English**: Deepgram STT and Cartesia TTS with UK voices
- **Phone Integration**: Telnyx SIP trunking for real phone calls
- **Address Validation**: UK postcode validation and delivery area checking
- **Order Management**: Complete order lifecycle tracking
- **Kitchen Integration**: ESC/POS printer support for order tickets
- **SMS Notifications**: Customer confirmations and shop alerts
- **Queue System**: Async processing with Bull/Redis
- **Monitoring**: Bull Board dashboard for queue management
- **Multi-shop Support**: Manage multiple pizza shops from one system

### Management Dashboard
- **Real-time Order Management**: View and update orders instantly
- **Analytics Dashboard**: Track sales, revenue, and popular items
- **Menu Management**: Add, edit, and manage menu items
- **Shop Settings**: Configure delivery areas, hours, and printer
- **Call Logs**: View call history and transcripts
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Modern UI**: React 18 + TypeScript + Tailwind CSS

## Architecture

```
Call Flow:
┌─────────────┐      ┌──────────┐      ┌─────────────┐
│   Customer  │─────▶│  Twilio  │─────▶│  LiveKit    │
│   (Phone)   │      │   SIP    │      │   Room      │
└─────────────┘      └──────────┘      └─────────────┘
                                              │
                                              ▼
                                    ┌──────────────────┐
                                    │  Python Agent    │
                                    │  STT → LLM → TTS │
                                    └──────────────────┘
                                              │
                                              ▼
                                    ┌──────────────────┐
                                    │  Node.js API     │
                                    │  (Express)       │
                                    └──────────────────┘
                                              │
                    ┌─────────────────────────┼─────────────────────┐
                    ▼                         ▼                     ▼
              ┌──────────┐            ┌─────────────┐      ┌──────────┐
              │ MongoDB  │            │    Redis    │      │  Twilio  │
              │ (Orders) │            │   (Queues)  │      │   SMS    │
              └──────────┘            └─────────────┘      └──────────┘
                                              │
                                    ┌─────────┴─────────┐
                                    ▼                   ▼
                              ┌──────────┐      ┌──────────┐
                              │ Printer  │      │   SMS    │
                              │ Service  │      │ Service  │
                              └──────────┘      └──────────┘
```

## Project Structure

```
pizza-order-agent/
├── agent/                          # Python Voice Agent
│   ├── pizza_agent.py             # LiveKit conversation handler
│   ├── prompts.py                 # British English system prompts
│   ├── tools.py                   # 5 Gemini function tools
│   ├── state_manager.py           # Redis session state
│   ├── config.py                  # Configuration
│   ├── main.py                    # Entry point
│   ├── requirements.txt           # Python dependencies
│   ├── Dockerfile                 # Container definition
│   └── .env.example               # Environment template
│
├── backend/                        # Node.js Express API
│   ├── src/
│   │   ├── index.ts               # Express app + Bull Board
│   │   ├── models/                # MongoDB schemas
│   │   │   ├── Shop.ts
│   │   │   ├── Order.ts
│   │   │   └── CallLog.ts
│   │   ├── routes/                # API endpoints
│   │   │   ├── orders.ts
│   │   │   ├── shops.ts
│   │   │   ├── menu.ts
│   │   │   ├── postcode.ts
│   │   │   └── webhooks.ts
│   │   ├── services/              # Business logic
│   │   │   ├── printer.ts        # ESC/POS printing
│   │   │   ├── sms.ts            # Twilio SMS
│   │   │   └── postcode.ts       # UK postcode utils
│   │   ├── queues/                # Bull queue workers
│   │   │   └── index.ts
│   │   ├── middleware/            # Express middleware
│   │   │   ├── auth.ts
│   │   │   ├── validation.ts
│   │   │   └── errorHandler.ts
│   │   ├── types/                 # TypeScript types
│   │   └── utils/                 # Utilities
│   ├── package.json
│   ├── tsconfig.json
│   ├── Dockerfile
│   └── .env.example
│
├── dashboard/                      # React Management Dashboard
│   ├── src/
│   │   ├── api/                   # API client & endpoints
│   │   ├── components/            # React components
│   │   │   ├── layout/            # Layout components
│   │   │   ├── orders/            # Order management
│   │   │   ├── menu/              # Menu management
│   │   │   ├── analytics/         # Charts and stats
│   │   │   ├── settings/          # Settings forms
│   │   │   └── ui/                # Reusable UI components
│   │   ├── hooks/                 # Custom React hooks
│   │   ├── pages/                 # Page components
│   │   ├── types/                 # TypeScript types
│   │   ├── utils/                 # Utility functions
│   │   ├── App.tsx                # Main app component
│   │   └── main.tsx               # Entry point
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── README.md
│
├── docs/                           # Documentation
│   ├── README.md                  # Documentation index
│   ├── START_HERE.txt             # Welcome guide
│   ├── QUICKSTART.md              # 5-minute setup
│   ├── PROJECT_SUMMARY.md         # Technical specs
│   └── DEPLOYMENT_CHECKLIST.md    # Production guide
│
├── docker-compose.yml              # Multi-container setup
├── .gitignore                      # Git exclusions
└── README.md                       # This file
```

## Prerequisites

- **Docker & Docker Compose** (recommended) OR:
  - Node.js 20+
  - Python 3.11+
  - MongoDB 7+
  - Redis 7+
- **API Keys Required**:
  - LiveKit (cloud or self-hosted)
  - Google Gemini API
  - Deepgram API
  - Cartesia API
  - Twilio Account (with phone number and SIP trunk)

## Quick Start

### 1. Clone Repository

```bash
git clone <repository-url>
cd pizza-order-agent
```

### 2. Configure Environment

Copy environment files and add your API keys:

```bash
# Backend
cp backend/.env.example backend/.env
# Agent
cp agent/.env.example agent/.env
```

Edit both `.env` files with your credentials:

**backend/.env:**
```env
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://mongodb:27017/pizza_orders
REDIS_URL=redis://redis:6379

# LiveKit
LIVEKIT_URL=wss://your-livekit-server.com
LIVEKIT_API_KEY=your_api_key
LIVEKIT_API_SECRET=your_api_secret
LIVEKIT_SIP_TRUNK=your_sip_trunk_id

# Twilio
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+44XXXXXXXXXX

LOG_LEVEL=info
```

**agent/.env:**
```env
LIVEKIT_URL=wss://your-livekit-server.com
LIVEKIT_API_KEY=your_api_key
LIVEKIT_API_SECRET=your_api_secret

GEMINI_API_KEY=your_gemini_key
DEEPGRAM_API_KEY=your_deepgram_key
CARTESIA_API_KEY=your_cartesia_key

BACKEND_URL=http://localhost:3000
REDIS_URL=redis://localhost:6379
LOG_LEVEL=INFO
```

### 3. Start Services

Using Docker (recommended):

```bash
docker-compose up -d
```

Or manually:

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

### 4. Create a Shop

```bash
curl -X POST http://localhost:3000/api/shops \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Tonys Pizza",
    "phone": "+447700900123",
    "email": "tony@pizza.co.uk",
    "ownerMobile": "+447700900456",
    "deliveryAreas": ["SW1", "SW2", "SW3", "W1"],
    "menu": [
      {
        "name": "Margherita",
        "sizes": {
          "Small": 8.99,
          "Medium": 11.99,
          "Large": 14.99
        }
      },
      {
        "name": "Pepperoni",
        "sizes": {
          "Small": 9.99,
          "Medium": 12.99,
          "Large": 15.99
        }
      }
    ],
    "settings": {
      "minimumDeliveryOrder": 10.00,
      "deliveryFee": 2.50,
      "estimatedDeliveryTime": 45,
      "estimatedCollectionTime": 20
    }
  }'
```

Save the returned `apiKey` for authenticated requests.

### 5. Configure Twilio

1. **Buy a UK phone number** in Twilio Console
2. **Create SIP Trunk** in Twilio → Elastic SIP Trunking
3. **Configure Voice Webhook**:
   - URL: `https://your-domain.com/webhooks/voice`
   - Method: POST
4. **Point your phone number** to the SIP trunk

### 6. Access the Dashboard

Open your browser and navigate to:
- **Dashboard**: http://localhost:3001
- **Backend API**: http://localhost:3000
- **Bull Board (Queue Monitor)**: http://localhost:3000/admin/queues

Login to the dashboard using your shop's API key.

### 7. Test the System

Call your Twilio number and the AI agent should answer! View the order in real-time on the dashboard.

## API Documentation

### Authentication

Protected routes require Bearer token authentication:

```bash
curl -H "Authorization: Bearer YOUR_API_KEY" \
  http://localhost:3000/api/orders
```

### Endpoints

#### Orders

**Create Order**
```http
POST /api/orders
Content-Type: application/json

{
  "shopId": "shop_id",
  "customerName": "John Smith",
  "customerPhone": "+447700900123",
  "orderType": "delivery",
  "items": [
    {
      "name": "Margherita",
      "size": "Large",
      "quantity": 2,
      "price": 14.99
    }
  ],
  "total": 32.48,
  "address": {
    "line1": "123 High Street",
    "city": "London",
    "postcode": "SW1A 2AA"
  }
}
```

**Calculate Total**
```http
POST /api/orders/calculate
Content-Type: application/json

{
  "items": [...],
  "shopId": "shop_id",
  "orderType": "delivery"
}
```

**Get Order**
```http
GET /api/orders/:id
```

**Update Order Status** (Authenticated)
```http
PATCH /api/orders/:id
Authorization: Bearer API_KEY
Content-Type: application/json

{
  "status": "preparing"
}
```

**Cancel Order** (Authenticated)
```http
POST /api/orders/:id/cancel
Authorization: Bearer API_KEY
Content-Type: application/json

{
  "reason": "Customer requested cancellation"
}
```

#### Shops

**Create Shop**
```http
POST /api/shops
Content-Type: application/json

{ ... shop data ... }
```

**Get Shop**
```http
GET /api/shops/:id
```

**Update Shop** (Authenticated)
```http
PATCH /api/shops/:id
Authorization: Bearer API_KEY
Content-Type: application/json

{ ... updates ... }
```

#### Postcode Validation

```http
POST /api/postcode/validate
Content-Type: application/json

{
  "postcode": "SW1A 2AA",
  "shopId": "shop_id"
}
```

#### Menu

```http
GET /api/menu/:shopId
PUT /api/menu/:shopId  # Authenticated
```

## Development Workflow

### Running Tests

```bash
cd backend
npm test
```

### Viewing Logs

```bash
# Docker
docker-compose logs -f backend
docker-compose logs -f agent

# Local
tail -f backend/combined.log
tail -f backend/error.log
```

### Queue Monitoring

Visit: `http://localhost:3000/admin/queues`

### Database Access

```bash
# MongoDB
docker exec -it pizza-mongodb mongosh pizza_orders

# Redis
docker exec -it pizza-redis redis-cli
```

## Voice Agent Conversation Flow

1. **Greeting**: "Hello, thanks for calling [Shop Name]!"
2. **Order Taking**: Listens for items, confirms each one
3. **Upselling**: Naturally suggests sides/drinks
4. **Delivery/Collection**: Asks order type
5. **Postcode Validation**: Checks delivery eligibility
6. **Order Confirmation**: Lists items and total
7. **Customer Details**: Name and phone
8. **Special Instructions**: Any requests
9. **Order Submission**: Creates order, provides number
10. **Closing**: Thanks and estimated time

### Function Calling

The agent uses these functions during conversation:

- `validate_postcode` - Check delivery area
- `check_item_availability` - Verify menu items
- `calculate_total` - Apply deals and fees
- `submit_order` - Create order in system
- `transfer_to_human` - Escalate to staff

## Deployment

### Production Checklist

- [ ] Use production MongoDB (Atlas, etc.)
- [ ] Use production Redis (Redis Cloud, AWS ElastiCache)
- [ ] Set `NODE_ENV=production`
- [ ] Use strong API keys
- [ ] Enable HTTPS/TLS
- [ ] Configure firewall rules
- [ ] Set up monitoring (Datadog, New Relic)
- [ ] Configure backups for MongoDB
- [ ] Set up log aggregation
- [ ] Test printer connectivity
- [ ] Verify Twilio webhooks are reachable
- [ ] Test SMS delivery to UK numbers

### Docker Production

```bash
docker-compose -f docker-compose.yml up -d
```

### Environment Variables

Ensure all `.env` files use production values, not defaults.

## Cost Estimation (Monthly)

Based on 1000 orders/month:

| Service | Cost |
|---------|------|
| Twilio Phone Number | ~£1 |
| Twilio Voice (10 min avg) | ~£100 |
| Twilio SMS (3 per order) | ~£15 |
| LiveKit Cloud | ~£50 |
| Gemini API (Flash) | ~£5 |
| Deepgram | ~£20 |
| Cartesia TTS | ~£10 |
| MongoDB Atlas (Shared) | £0 (free tier) |
| Redis Cloud | £0 (free tier) |
| **Total** | **~£200/month** |

*Costs scale with call volume and duration*

## Troubleshooting

### Agent Not Connecting

- Check LiveKit credentials
- Verify WebSocket URL is accessible
- Check agent logs: `docker logs pizza-agent`

### Calls Not Coming Through

- Verify Twilio webhook URL is publicly accessible
- Check webhook is set to POST
- Review Twilio debugger logs

### SMS Not Sending

- Verify Twilio credentials
- Check phone number is SMS-capable
- Review SMS logs in backend

### Printer Not Working

- Verify printer IP and port
- Test network connectivity: `telnet <printer_ip> <port>`
- Check ESC/POS compatibility

### Orders Not Saving

- Check MongoDB connection
- Verify shop exists in database
- Review backend logs

## UK-Specific Features

- **British English** voices (Deepgram + Cartesia)
- **UK terminology**: "collection" not "pickup", "postcode" not "zip"
- **£ GBP** pricing
- **UK phone format**: +44XXXXXXXXXX
- **Postcode validation**: Proper UK format (e.g., SW1A 2AA)
- **Tuesday deals**: 2-for-1 pizzas (example deal logic)

## Contributing

1. Fork repository
2. Create feature branch
3. Make changes with tests
4. Submit pull request

## License

MIT License - See LICENSE file

## Support

For issues, questions, or feature requests:
- GitHub Issues: [repository-url/issues]
- Email: support@example.com

---

**Built with**:
- Voice Agent: LiveKit, Google Gemini, Deepgram, Cartesia, Python
- Backend: Node.js, Express, MongoDB, Redis, Twilio
- Dashboard: React, TypeScript, Vite, Tailwind CSS, TanStack Query

**Designed for**: UK Pizza Shops
