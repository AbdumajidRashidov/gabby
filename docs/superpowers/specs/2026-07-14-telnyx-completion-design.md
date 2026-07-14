# Telnyx Completion: Finish the Voice/SMS Migration

**Date:** 2026-07-14
**Status:** Approved

## Goal

Make Telnyx the single, working telephony provider (voice + SMS) for the UK
pizza voice agent, completing the partial migration from commit 7bf2777.
Success = a real inbound phone call reaches the LiveKit voice agent with
correct shop context, and every SMS type the system enqueues actually sends.

## Context (confirmed with owner)

- No Telnyx account exists yet; no LiveKit/Deepgram/Cartesia/Gemini
  credentials exist either — the external stack is set up from scratch via a
  runbook the owner executes.
- The system is not live; no cutover concerns. Telnyx is wired directly as
  THE provider.
- Chosen approach: **complete the existing call-control architecture**
  (Telnyx webhook → backend pre-checks → LiveKit room + SIP transfer), not a
  rework to pure LiveKit dispatch.

## Current state (verified by code inspection, 2026-07-14)

Implemented and kept as-is:
- `backend/src/providers/telnyx/` — voice provider (answer/transfer/hangup/
  speak via Call Control API v2), SMS provider (`POST /messages`).
- `backend/src/routes/webhooks.ts` — `POST /webhooks/telnyx/voice`:
  `call.initiated` → shop lookup by dialed number → spoken rejection when no
  shop / not accepting orders → `answerCall` → create LiveKit room
  `order-{callControlId}` with `metadata: JSON.stringify({shopId, callSid,
  customerPhone})` → CallLog → SIP transfer to
  `sip:{roomName}@{LIVEKIT_SIP_TRUNK}`; `call.hangup` → CallLog completed +
  room deleted. `POST /webhooks/telnyx/sms` — logging only.
- SMS service sends: confirmation, shop notification, status update,
  cancellation. Agent dispatch: automatic (worker registered without
  `agent_name` joins every room).
- The `twilio` npm package is already removed.

Broken / missing (the work):

1. **Agent metadata parse** — `agent/pizza_agent.py` entrypoint calls
   `.get()` on `ctx.room.metadata`, which LiveKit delivers as a JSON string.
   Real calls raise `AttributeError` and fall back to test-mode shop lookup.
2. **Modification SMS** — `routes/orders.ts:664` enqueues
   `smsQueue.add('send-modification', {orderId, changes})` but no processor
   is registered and `sms.ts` has no `sendModification` method. Jobs never
   run.
3. **Webhook signature verification** — `verifyWebhookSignature()` exists on
   both providers but (a) is never called from the routes, and (b) computes
   HMAC-SHA256 while Telnyx signs webhooks with **Ed25519**
   (`telnyx-signature-ed25519` + `telnyx-timestamp` headers). Endpoints
   currently trust any caller.
4. **Deploy config still Twilio** — `docker-compose.prod.yml:56-58` and
   `docker-compose.staging.yml:56-58` inject `TWILIO_*` and no `TELNYX_*`;
   `.env.production.example`, `.env.staging.example`, `backend/.env.example`
   likewise; `.github/workflows/README.md` documents `TWILIO_*` secrets;
   `backend/src/types/index.ts:45` has a dead `TwilioVoiceWebhook` interface;
   `README.md` describes a Twilio architecture throughout.

## Design

### Unit 1: Agent metadata parse (agent/pizza_agent.py)

In `entrypoint`, parse `ctx.room.metadata` with `json.loads` guarded by
try/except; on empty or unparseable metadata, keep the existing console/test
fallback path (`TEST_SHOP_ID` → first-available-shop) unchanged. `shopId`,
`callSid`, `customerPhone` come from the parsed dict exactly as the backend
stringifies them in `webhooks.ts`.

### Unit 2: Modification SMS (backend)

- `sms.ts`: add `sendModification(orderId, changes)` mirroring the existing
  `sendStatusUpdate` style — fetch order + shop, compose a short customer
  message including order number, the `changes` summary, and new total, send
  via `getTelnyxSMSProvider().sendSMS`.
- `queues/index.ts`: register `smsQueue.process('send-modification', ...)`
  calling it, with the same error-handling/logging pattern as the four
  existing processors.
- Payload contract is what `orders.ts:664` already enqueues: `{orderId,
  changes}` where `changes` is a human-readable string.

### Unit 3: Webhook authentication (backend)

- Rewrite `verifyWebhookSignature` in both providers to Telnyx's actual
  scheme: Ed25519 over `{telnyx-timestamp}|{raw request body}` verified with
  Node's built-in `crypto.verify(null, message, publicKeyObject, signature)`
  against `TELNYX_PUBLIC_KEY` (base64). Exact header/format details are
  pinned against current Telnyx docs during implementation, not memory.
- Enforce in both `/webhooks/telnyx/*` routes via a shared middleware that
  reads the raw body: when `TELNYX_PUBLIC_KEY` is set, invalid/missing
  signatures → 401 and log; when unset, allow but log a prominent warning
  (dev convenience, prod runbook makes setting it mandatory).
- Requires capturing the raw request body for these routes (express.json
  `verify` hook or `express.raw` on the webhook router) — implementation
  detail decided in the plan.

### Unit 4: Config and docs sweep

- `docker-compose.prod.yml` / `docker-compose.staging.yml`: replace the
  `TWILIO_*` env block with the `TELNYX_*` + `LIVEKIT_SIP_TRUNK` set that
  `docker-compose.yml` already passes.
- `.env.production.example`, `.env.staging.example`, `backend/.env.example`:
  same replacement.
- `.github/workflows/README.md`: document `TELNYX_*` secrets, drop
  `TWILIO_*`.
- Delete dead `TwilioVoiceWebhook` interface from `backend/src/types/index.ts`.
- `README.md`: update architecture diagram, feature list, env examples, and
  setup steps from Twilio to Telnyx.

### Unit 5: Setup runbook (new doc)

`docs/TELNYX_SETUP_RUNBOOK.md`, replacing/superseding the stale
`TELNYX_QUICK_START.md` claims. Ordered, dashboard-by-dashboard steps the
owner performs, each ending in a copy-pasteable env var:

1. LiveKit Cloud project → `LIVEKIT_URL`, `LIVEKIT_API_KEY`,
   `LIVEKIT_API_SECRET`; enable SIP, create inbound trunk + dispatch rule
   that routes a call addressed to `order-{id}@…` into the room of that
   name (exact rule type pinned against current LiveKit docs during
   implementation) → `LIVEKIT_SIP_TRUNK`.
2. Telnyx account → API key (`TELNYX_API_KEY`), public key
   (`TELNYX_PUBLIC_KEY`); buy UK number with Voice+SMS
   (`TELNYX_PHONE_NUMBER`); Call Control application with webhook URL →
   `/webhooks/telnyx/voice`; messaging profile webhook →
   `/webhooks/telnyx/sms`; SIP connection pointing at the LiveKit SIP
   endpoint; assign number.
3. Deepgram, Cartesia, Gemini key signup → agent env.
4. Local test path with a tunnel (ngrok or equivalent) before any deploy.
5. Live test-call checklist (see Verification).

### Out of scope (YAGNI, explicitly deferred)

- Inbound SMS handling (route stays log-only).
- Non-initiated/non-hangup voice events stay no-ops.
- Outbound calls, MMS, call recording.
- Pure-LiveKit-dispatch rework (approach B).

## Error handling

- Webhook route: signature failure → 401, never 500; malformed event JSON →
  200 with warning log (Telnyx retries on non-2xx; bad payloads shouldn't
  retry forever).
- Room-create failure currently logs and continues into a doomed transfer —
  change to: speak an apology ("Sorry, we're having technical difficulties,
  please call back") and hang up instead of transferring into nothing.
- SMS processor failures keep existing Bull retry/log behavior.

## Verification

Local (no credentials, done by the implementer):
- Backend build + simulated Telnyx webhook POSTs against a running backend:
  valid-signature accept, bad-signature 401, no-key warning path,
  unknown-shop and shop-closed speak paths (observed via provider-call
  failure logs), hangup path.
- `send-modification`: modify an order via the API with Redis running,
  observe the processor fire and fail only at the Telnyx HTTP call.
- Agent: `python3 -m py_compile` plus a direct run of the entrypoint's
  metadata parsing against the exact string `webhooks.ts` produces.

Live (after owner completes the runbook — final phase of this project):
- Call the Telnyx UK number → hear the agent greet with the right shop name
  → place a real order → kitchen/dashboard shows it → confirmation SMS
  arrives → modify the order via a second call → modification SMS arrives.
