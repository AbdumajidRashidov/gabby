---
name: verify
description: How to run and drive the gabby stack locally for verification — backend API + dashboard UI against docker Mongo/Redis
---

# Verifying gabby locally

## What can and can't run

- **Backend API + dashboard UI**: fully drivable locally (below).
- **Voice agent loop**: NOT drivable without external keys (LIVEKIT_*, GEMINI_API_KEY, DEEPGRAM_API_KEY, CARTESIA_API_KEY) — no .env files exist in the repo. Agent-side changes can only be exercised up to `python3 -m py_compile`.

## Bring up dependencies

- Host port 6379 is taken by another project's Redis — do NOT use compose's redis service. Instead:
  `docker run -d --name pizza-redis-verify -p 127.0.0.1:6380:6379 redis:7-alpine`
- Mongo: `docker compose up -d mongodb` (port 27017). Use a dedicated DB name (e.g. `pizza_verify`) and `db.dropDatabase()` when done; `docker compose stop mongodb` after.

## Run the backend (from backend/, after `npm run build`)

```
MONGODB_URI="mongodb://localhost:27017/pizza_verify" REDIS_URL="redis://localhost:6380" \
PORT=3010 BACKEND_URL="http://localhost:3010" SUPER_ADMIN_API_KEY="verify-super-key" \
DASHBOARD_URL="http://localhost:3001" node dist/index.js
```

- `BACKEND_URL` must point at itself — the order-modify route self-fetches `/api/orders/calculate`.
- `DASHBOARD_URL` is the CORS origin — serve the dashboard on that exact port.
- Health: `GET /health`.

## Run the dashboard against it

```
cd dashboard && VITE_API_BASE_URL=http://localhost:3010 VITE_API_URL=http://localhost:3010 npm run build
npx vite preview --port 3001 --strictPort
```

Login at /login uses the shop **apiKey** returned by `POST /api/shops` (unauthenticated route). Rebuild the dashboard plainly afterward — the API URL is baked in at build time.

## Useful flows / gotchas

- `POST /api/shops` and `POST /api/orders` need no auth; PATCH/PUT/cancel/list need `Authorization: Bearer <shop apiKey or SUPER_ADMIN_API_KEY>`.
- Shop update is `PATCH /api/shops/:id` (PUT returns 404).
- Seed legacy/edge-case orders directly: `docker exec pizza-mongodb mongosh pizza_verify --eval '...'` (supply a unique high `orderNumber`).
- Expected log noise without keys: SMS queue jobs fail with "Telnyx configuration missing"; print jobs fail without a printer. Non-blocking.
- Known pre-existing: `send-modification` SMS job type has no queue processor; OrderCard renders a stray "0" on delivery orders with discount 0 (`{order.discount && ...}` JSX leak).
