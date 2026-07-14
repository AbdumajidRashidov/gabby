# Telnyx + LiveKit Setup Runbook (UK)

Goal: go from zero accounts to a live test call. Do the sections in order —
each step ends with the exact env var(s) you copy into an env file.

Backend contract this runbook is built against (verified in code, not assumed):
- Webhooks: `POST /webhooks/telnyx/voice` and `POST /webhooks/telnyx/sms`
  (mounted at `/webhooks` in `backend/src/index.ts:110`, routes defined in
  `backend/src/routes/webhooks.ts`).
- On `call.initiated`, the backend pre-creates a LiveKit room named
  `order-{callControlId}` **with metadata already set** (`webhooks.ts:87-102`),
  then transfers the live call to `sip:order-{callControlId}@{LIVEKIT_SIP_TRUNK}`
  (the transferCall block in webhooks.ts). The room must already exist by the
  time LiveKit's SIP side routes the call into it — the dispatch rule in
  Section 1 must **join** that room, not create a new one.
  **Room-naming contract:** the room name is not the raw `call_control_id` —
  Telnyx ids look like `v3:AbC…`, and the colon is illegal in a SIP userinfo
  part, so `roomNameForCall()` in `webhooks.ts` strips the id to
  `[A-Za-z0-9_-]` before building `order-<sanitized-id>`. The same helper is
  used for room creation, the SIP transfer URI, and the hangup-cleanup
  `deleteRoom` call, so all three stay in sync.
- The voice webhook looks the shop up with `Shop.findOne({ phone: to })`
  (`webhooks.ts:42`), and `Shop.phone` is validated as `/^\+44\d{10}$/`
  (`backend/src/models/Shop.ts:87-98`) — the Telnyx number must be stored on the
  shop in that exact `+44` form.
- `TELNYX_PUBLIC_KEY` gates Ed25519 signature verification in
  `backend/src/middleware/telnyxWebhook.ts`: if unset, the middleware logs a
  warning and lets every request through unverified. **Required for
  production.**

---

## 1. LiveKit Cloud

### 1.1 Create the project
1. Sign up / log in at https://cloud.livekit.io.
2. Create a project (e.g. `gabby-uk`).
3. Dashboard → **Settings → Project Settings** shows the project's WebSocket
   URL → `LIVEKIT_URL` (`wss://<subdomain>.livekit.cloud`).
4. Dashboard → **Settings → Keys** → **Create Key**. The secret is shown once —
   copy both now.

   → `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`

### 1.2 Install and point the CLI at the project
```bash
# macOS
brew install livekit-cli
# Linux
curl -sSL https://get.livekit.io/cli | bash

lk project add gabby-uk \
  --url "$LIVEKIT_URL" \
  --api-key "$LIVEKIT_API_KEY" \
  --api-secret "$LIVEKIT_API_SECRET" \
  --default
```

### 1.3 Create the inbound SIP trunk
Our call routing does **not** key off the Telnyx phone number at the LiveKit
side — the SIP URI the backend dials is `sip:order-<callControlId>@<host>`,
a value that changes on every call and is never a real phone number. Per
LiveKit's inbound-trunk docs
(https://docs.livekit.io/telephony/accepting-calls/inbound-trunk.md,
"Accepting calls to any phone number"): *"You can configure an inbound trunk
to accept incoming calls to any phone number by setting the `numbers`
parameter to an empty array. When using this configuration, you must provide
either a username and password for authentication or specify the
`allowed_addresses` parameter."* So: leave `numbers` empty and authenticate
the trunk with a username/password instead.

Generate a credential pair (used again in Telnyx Section 2.6):
```bash
export SIP_TRUNK_USER="gabby-inbound"
export SIP_TRUNK_PASS="$(openssl rand -hex 16)"
```

`inbound-trunk.json`:
```json
{
  "name": "Telnyx inbound (order routing)",
  "numbers": []
}
```

```bash
lk sip inbound create inbound-trunk.json \
  --auth-user "$SIP_TRUNK_USER" \
  --auth-pass "$SIP_TRUNK_PASS"
```
Note the printed trunk ID (e.g. `ST_xxxxxxxxxxxx`) — needed for the dispatch
rule below.

Your project's SIP host is `<subdomain>.sip.livekit.cloud`
(https://docs.livekit.io/telephony/start/sip-trunk-setup.md — *"The SIP
endpoint is the LiveKit SIP URI without the 'sip:' prefix. ... locate your SIP
URI within your project settings or derive it from your project ID using the
LiveKit CLI"*). It's shown on the Dashboard's **Telephony** page, or via
`lk project list --json`.

   → `LIVEKIT_SIP_TRUNK` = the host only, e.g. `gabby-uk-abc123.sip.livekit.cloud`
   — **no `sip:` prefix**. `webhooks.ts:131` builds the full URI itself
   (`` `sip:${roomName}@${livekitSipTrunk}` ``); `backend/.env.example` ships
   the corrected placeholder (`your-project.sip.livekit.cloud`, host only) —
   adding a `sip:` prefix yourself produces a malformed double-`sip:` URI.

### 1.4 Create the dispatch rule (routes the call into the existing room)
**Research finding (not a guess — pinned against current LiveKit docs):**
LiveKit's dispatch-rule overview
(https://docs.livekit.io/telephony/accepting-calls/dispatch-rule.md,
"Accepting calls > Dispatch rule > Overview") states: *"A dispatch rule
determines how inbound SIP callers are routed to LiveKit rooms. When a call
reaches a SIP trunk, the service identifies a matching rule to add the caller
as a participant, creating the room automatically if it does not already
exist."* — i.e. if the target room already exists, the SIP participant simply
joins it; existing metadata is left untouched. Combined with the **Callee
dispatch rule** (`dispatchRuleCallee`), documented on the same page: *"Callee
dispatch rules route callers into rooms based on the number they dialed. The
room name is constructed using the called phone number, with an optional
prefix."* The "called number" here is the user part of the dialed SIP
URI — LiveKit doesn't require it to be a real E.164 number, it's just the
callee identifier from the INVITE. With **no `roomPrefix`**, the computed room
name is exactly the dialed identifier, i.e. exactly `order-<callControlId>` —
the same room `webhooks.ts` already created. This is the mechanism the task
requires; no other dispatch-rule type (`dispatchRuleDirect` targets one fixed,
hardcoded room name; `dispatchRuleIndividual` mints a brand-new room per
caller) does this, so the runbook proceeds on `dispatchRuleCallee`.

> Do **not** set `roomPrefix` to `"order-"` — the dialed identifier already
> contains that prefix, so prefixing again would compute
> `order-order-<callControlId>`, a room that doesn't exist.

`dispatch-rule.json`:
```json
{
  "dispatch_rule": {
    "trunk_ids": ["<SIP trunk ID from 1.3>"],
    "rule": {
      "dispatchRuleCallee": {
        "randomize": false
      }
    },
    "name": "order-routing"
  }
}
```
```bash
lk sip dispatch create dispatch-rule.json
```

Note on `randomize: false`: LiveKit's docs warn this setting can route
unrelated callers dialing the *same* number into a shared room
("Dispatch to rooms > Shared rooms" in
https://docs.livekit.io/llms-full.txt). That risk doesn't apply here because
the "called number" the backend dials is already unique per call
(`order-<callControlId>`, freshly minted for every inbound call) — there's
never a second caller dialing the same identifier.

This step produces no new env var — it wires `LIVEKIT_SIP_TRUNK` (already
captured) to the existing room.

---

## 2. Telnyx

### 2.1 Account + API key
1. Sign up at https://telnyx.com → Mission Control Portal.
2. **Account Settings → API Keys → Create API Key.**

   → `TELNYX_API_KEY`

### 2.2 Webhook signature public key
Mission Control Portal → **Keys & Credentials** section (per
https://developers.telnyx.com/docs/messaging/messages/receiving-webhooks:
*"Your public key, used for webhook signature verification, can be found in
the Mission Control Portal under the 'Keys & Credentials' section."*) → copy
the Ed25519 public key shown there.

   → `TELNYX_PUBLIC_KEY` — **required for production.** Leaving this unset
   makes `telnyxWebhookAuth` (`backend/src/middleware/telnyxWebhook.ts:34-40`)
   accept every webhook request without checking the
   `telnyx-signature-ed25519` / `telnyx-timestamp` headers at all.

### 2.3 Buy a UK number
Portal → **Real-Time Communications → Numbers → Buy Numbers** → Country:
United Kingdom, Features: Voice + SMS → search, add to cart, purchase.

   → `TELNYX_PHONE_NUMBER` = the number exactly as issued, in `+44` E.164 form
   (e.g. `+447700900123`). This must later equal the shop's `phone` field
   verbatim (Section 4).

### 2.4 Call Control application (voice webhook)
`<your-host>` below is provisional — for the local test in Section 5 it
becomes your ngrok HTTPS host, and you'll come back to this application to
update the webhook URL once ngrok is running.

Portal → **Real-Time Communications → Call Control → Applications → Create
Application.**
- Name it (e.g. `gabby-voice`).
- Webhook API Version: **2**.
- Webhook URL: `https://<your-host>/webhooks/telnyx/voice`, method **POST**.
- Save, then attach the number: **Numbers → My Numbers →** click the number →
  **Voice** tab → set Connection/Application to the app you just created.

   → `TELNYX_WEBHOOK_URL` = the same URL, `https://<your-host>/webhooks/telnyx/voice`.
   This is what `TelnyxVoiceProvider.answerCall` sends as the Call Control
   `webhook_url` override (`backend/src/providers/telnyx/TelnyxVoiceProvider.ts:52`)
   — keep it identical to the application's webhook so command-result
   callbacks land on the same route.

### 2.5 Messaging profile (SMS webhook)
Portal → **Messaging → Messaging Profiles → Create Profile.**
- Inbound Webhook URL: `https://<your-host>/webhooks/telnyx/sms`.
- Attach the number: profile → **Numbers** tab → add the purchased number (or
  **Numbers → My Numbers →** number → **Messaging** tab → select this
  profile).

No new env var here — `TelnyxSMSProvider.sendSMS` sets
`use_profile_webhooks: true` (`backend/src/providers/telnyx/TelnyxSMSProvider.ts:52`),
so Telnyx always uses this profile's webhook regardless of
`TELNYX_WEBHOOK_URL`.

### 2.6 SIP connection (FQDN) — the transfer leg
This is the outbound leg Telnyx uses to actually deliver the SIP INVITE to
LiveKit when the backend calls transfer (the transferCall block in
webhooks.ts, building `sip:order-<sanitized-id>@{LIVEKIT_SIP_TRUNK}`). Per
LiveKit's Telnyx quickstart
(https://docs.livekit.io/sip/quickstarts/configuring-telnyx-trunk):
1. **Real-Time Communications → Outbound Voice Profiles → Create Profile**
   (any name, e.g. `gabby-livekit-outbound`).
2. **Real-Time Communications → SIP Trunking → Create SIP Connection → FQDN.**
   - FQDN: the `LIVEKIT_SIP_TRUNK` host from Section 1.3.
   - Port `5060`, Transport **TCP** (recommended), destination and
     origination number format **+E.164**.
   - Username / password: the same `SIP_TRUNK_USER` / `SIP_TRUNK_PASS` you
     generated in Section 1.3 — this is exactly the credential LiveKit's
     inbound trunk checks, since its `numbers` list is empty and
     username/password is the only auth configured.
   - Outbound voice profile: the one created above.

No new env var — this is transport-level SIP auth between Telnyx and
LiveKit, never read by the application.

---

## 3. AI services

- Deepgram (https://console.deepgram.com) → API key → `DEEPGRAM_API_KEY`
- Cartesia (https://play.cartesia.ai) → API key → `CARTESIA_API_KEY`
- Google AI Studio (https://aistudio.google.com) → API key → `GEMINI_API_KEY`

---

## 4. Env assembly

```bash
cp backend/.env.example backend/.env
cp agent/.env.example agent/.env
```

Fill in every var collected above. Two corrections vs. the shipped examples:
- `LIVEKIT_SIP_TRUNK` — host only, no `sip:` prefix (Section 1.3).
- `MONGODB_URI` / `REDIS_URL` — if you're using this repo's `docker-compose.yml`
  for local testing, these are overridden to the in-container hostnames
  (`mongodb`, `redis`) by the compose file itself; the `.env` values only
  matter if you run the backend outside Docker.

**Two auth vars that aren't collected from any external provider above:**
- `SUPER_ADMIN_API_KEY` (**backend/.env**) — generate a random 32+ character
  secret yourself, e.g. `openssl rand -hex 32`. The backend's `authMiddleware`
  (`backend/src/middleware/auth.ts`) 500s **every** authenticated route
  (shop list/update/delete, order management, etc.) if this is unset — it's
  not optional even for a local test.
- `BACKEND_API_KEY` (**agent/.env**) — the Bearer token the Python agent sends
  when it calls `GET /api/shops/:id` and `GET /api/shops` to fetch shop
  config (`agent/config.py`, `agent/pizza_agent.py`). Set it to either the
  shop's own `apiKey` (returned by `POST /api/shops` below — scoped to that
  one shop) or the same value as `SUPER_ADMIN_API_KEY` (works for any shop,
  useful when testing with multiple shops).

**IMPORTANT:** the shop document's `phone` in Mongo must equal
`TELNYX_PHONE_NUMBER` exactly, in `+44` E.164 form — the voice webhook looks
shops up with `Shop.findOne({ phone: to })` (`webhooks.ts:42`), and there's no
fallback if it doesn't match (the caller gets "this number is not
configured" and the call is hung up).

Create the shop and get its dashboard API key:
```bash
curl -X POST http://localhost:3000/api/shops \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Pizzeria",
    "phone": "'"$TELNYX_PHONE_NUMBER"'",
    "email": "owner@example.com",
    "ownerMobile": "+447900000000"
  }'
```
Save the `apiKey` from the response — it's the dashboard login credential,
and (per above) a valid value for `BACKEND_API_KEY` in `agent/.env`.
Add menu items afterwards from the dashboard's Menu page (a shop with no menu
can still answer and greet, but can't take an order).

**Docker Compose note:** `docker-compose.yml` substitutes `${VAR}` references
from a **project-root** `.env` file (Docker Compose's own variable
substitution), not from `backend/.env` / `agent/.env` directly. For the local
test in Section 5, also create a root-level `.env` with the same
`LIVEKIT_*`, `TELNYX_*`, `SUPER_ADMIN_API_KEY`, `BACKEND_API_KEY`,
`GEMINI_API_KEY`, `DEEPGRAM_API_KEY`,
`CARTESIA_API_KEY` values (e.g. `cat backend/.env agent/.env | sort -u > .env`,
then dedupe), or `export` them in your shell before `docker compose up`.

---

## 5. Local test before deploying

1. Backend listens on port `3000` inside `docker-compose.yml`'s container
   (`PORT=3000`, mapped `3000:3000` — note this differs from
   `backend/.env.example`'s standalone default of `5050`). Tunnel that port:
   ```bash
   ngrok http 3000
   ```
2. Set both Telnyx webhook URLs (Section 2.4 Call Control application,
   Section 2.5 Messaging profile) to the ngrok HTTPS host, e.g.
   `https://<ngrok-id>.ngrok-free.app/webhooks/telnyx/voice` and
   `.../webhooks/telnyx/sms`. Update `TELNYX_WEBHOOK_URL` to match the voice
   one.
3. Bring the stack up:
   ```bash
   docker compose up
   ```
4. Run the dashboard separately (not in `docker-compose.yml`):
   ```bash
   cd dashboard && cp .env.example .env
   # edit .env: VITE_API_BASE_URL / VITE_API_URL / VITE_WS_URL → http://localhost:3000
   # (the shipped example defaults to :5050, the standalone-backend port, not
   # the docker-compose port)
   npm install && npm run dev
   ```
   Open http://localhost:3001 and log in with the shop's `apiKey`.
5. Watch the backend logs for a verified webhook receipt:
   ```bash
   docker compose logs -f backend
   ```
   Look for `"Telnyx voice webhook received"` with no accompanying
   `"Telnyx webhook rejected"` line (a rejection there means
   `TELNYX_PUBLIC_KEY` doesn't match the number's Call Control application, or
   the ngrok tunnel/webhook URL is stale).

---

## 6. Live test checklist

1. Call the number → agent greets with the shop's name (proves the room
   metadata set at creation — `shopId`, `callSid`, `customerPhone` — survived
   into the agent's session; this is the fix the metadata-string bug required).
2. Ask for the menu, order one pizza with a postcode → order appears on the
   dashboard.
3. Confirmation SMS arrives.
4. Call again, modify the order → modification SMS arrives (new total).
5. Cancel via the dashboard → cancellation SMS arrives.
6. Hang up → `CallLog` status becomes `completed` and the LiveKit room is
   deleted (`webhooks.ts:164-182`; both visible in backend logs).

---

## 7. Troubleshooting

- **`"Telnyx webhook rejected"` in backend logs** — `TELNYX_PUBLIC_KEY`
  doesn't match the number's Call Control application, or the ngrok
  tunnel/webhook URL is stale (see Section 5, step 5).
- **Caller hears dead air after the call is answered** — the agent worker is
  down, or the transfer to LiveKit failed. Check the backend log for a
  `"Failed to transfer call to LiveKit"` entry (logged by the transferCall
  block in webhooks.ts when `transferResult.success` is false — the caller
  should instead hear a "technical difficulties" message and the call should
  be hung up after 5s in that case, so silence specifically points at the
  agent side); then check the agent worker's liveness (`docker compose logs
  -f agent` / process status) — a crashed or never-started worker leaves the
  SIP participant sitting in the LiveKit room with no agent to greet it.
