# Pizza Order Voice Agent - Documentation

Welcome to the complete documentation for the Pizza Order Voice Agent System.

## 📖 Documentation Index

### Getting Started

1. **[START_HERE.txt](START_HERE.txt)** - Read this first!
   - Quick overview of the system
   - Key features summary
   - 3-command quick start
   - Cost estimates
   - Technology stack

2. **[QUICKSTART.md](QUICKSTART.md)** - 5-Minute Setup Guide
   - Step-by-step installation
   - Environment configuration
   - First shop creation
   - Testing procedures
   - Troubleshooting basics

### Development

3. **[PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)** - Technical Specifications
   - Complete component breakdown
   - Files created (70+ files)
   - Technology stack details
   - Architecture highlights
   - API endpoint reference
   - Data flow diagrams

### Deployment

4. **[DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md)** - Production Guide
   - Pre-deployment setup
   - API key configuration
   - Environment variables
   - Security hardening
   - Monitoring setup
   - Cost monitoring
   - Maintenance plan
   - Emergency procedures
   - Complete production checklist

## 📚 Additional Resources

### In the Main README

The [main README.md](../README.md) contains:
- System architecture diagrams
- Detailed API documentation
- Development workflow
- UK-specific features
- Contributing guidelines

### Code Documentation

- **Agent Code**: See `agent/` directory
  - `prompts.py` - System prompts and conversation flow
  - `tools.py` - Function declarations and implementations
  - `state_manager.py` - Session state management

- **Backend Code**: See `backend/src/` directory
  - `routes/` - API endpoint implementations
  - `services/` - Business logic (printer, SMS, postcode)
  - `queues/` - Bull queue workers

- **Dashboard Code**: See `dashboard/` directory
  - `README.md` - Dashboard-specific documentation
  - `QUICKSTART.md` - Dashboard setup guide
  - `IMPLEMENTATION_GUIDE.md` - Complete code templates
  - `src/pages/` - Page components (Orders, Dashboard, etc.)
  - `src/api/` - API client and endpoints

## 🎯 Quick Navigation

### I want to...

**Get started quickly**
→ Read [START_HERE.txt](START_HERE.txt), then [QUICKSTART.md](QUICKSTART.md)

**Understand the architecture**
→ Read [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)

**Deploy to production**
→ Follow [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md)

**Customize the voice agent**
→ Edit `agent/prompts.py` for conversation style

**Add menu items**
→ Use the `/api/menu/:shopId` endpoint

**Integrate with my POS system**
→ Set `posWebhook` in shop configuration

**Monitor the system**
→ Visit `/admin/queues` for Bull Board dashboard
→ Visit http://localhost:3001 for Management Dashboard

**Use the dashboard**
→ See [dashboard/QUICKSTART.md](../dashboard/QUICKSTART.md)

**Troubleshoot issues**
→ Check [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md) Emergency Procedures

## 📞 Support

For help with:
- **Setup issues**: See [QUICKSTART.md](QUICKSTART.md) Troubleshooting section
- **Production deployment**: See [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md)
- **Technical details**: See [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)
- **General questions**: Check the main [README.md](../README.md)

## 🗂️ Documentation Structure

```
docs/
├── README.md (this file)         # Documentation index
├── START_HERE.txt                # First-time welcome
├── QUICKSTART.md                 # 5-minute setup guide
├── PROJECT_SUMMARY.md            # Technical specifications
└── DEPLOYMENT_CHECKLIST.md       # Production deployment
```

## 📝 Document Version

All documentation is for **Version 1.0.0** of the Pizza Order Voice Agent System.

Last updated: October 2024

---

Happy ordering! 🍕
