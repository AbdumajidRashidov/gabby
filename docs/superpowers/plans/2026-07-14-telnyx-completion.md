# Telnyx Completion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish the Twilio→Telnyx migration so a real inbound call reaches the LiveKit agent with correct shop context and every enqueued SMS type actually sends.

**Architecture:** Complete the existing call-control design (Telnyx webhook → backend pre-checks → LiveKit room + SIP transfer). Four code fixes (agent metadata parse, modification SMS, Ed25519 webhook auth, deploy config) plus a from-scratch setup runbook. Spec: `docs/superpowers/specs/2026-07-14-telnyx-completion-design.md`.

**Tech Stack:** Python 3 (LiveKit agent), Node/TypeScript + Express + Bull (backend), Node built-in `crypto` for Ed25519 (no new dependencies).

## Global Constraints

- Work on branch `telnyx-completion` (already created; spec committed there).
- **No test infrastructure exists.** Per-task verification = build/compile + driving the running backend with curl (recipes given per task; `.claude/skills/verify/SKILL.md` documents how to run the stack locally — Mongo via compose, Redis on port 6380, backend on :3010).
- Do NOT add the `telnyx` npm SDK or any new dependency — providers use axios; signature verification uses Node built-in `crypto`.
- Telnyx webhook signature scheme (pinned from current Telnyx docs): Ed25519 signature, base64, over the message `{telnyx-timestamp}|{raw request body}`; headers `telnyx-signature-ed25519` and `telnyx-timestamp` (unix seconds); public key is base64 from Mission Control Portal.
- Spoken text and SMS copy must match the strings given in this plan verbatim.
- Commit at the end of every task with the message given, ending with:
  `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`

---

### Task 1: Agent — parse room metadata as JSON

**Files:**
- Modify: `agent/pizza_agent.py:1-10` (imports), `agent/pizza_agent.py:349-356` (entrypoint metadata read)

**Interfaces:**
- Consumes: the backend writes room metadata as `JSON.stringify({shopId, callSid, customerPhone})` (`backend/src/routes/webhooks.ts:83-87`).
- Produces: entrypoint variables `shop_id`, `call_sid`, `caller_phone` with unchanged downstream semantics; empty/invalid metadata falls through to the existing TEST_SHOP_ID/first-shop fallback exactly as before.

- [ ] **Step 1: Add the json import**

`agent/pizza_agent.py` line 1 area currently starts `import os`. Add `import json` on its own line after `import os`.

- [ ] **Step 2: Replace the metadata read**

Replace (current lines 349–356):

```python
    # Extract shop info from room metadata
    metadata = ctx.room.metadata
    shop_id = metadata.get("shopId") if metadata else None
    call_sid = metadata.get("callSid") if metadata else ctx.room.name
    caller_phone = metadata.get("customerPhone") if metadata else None
```

with:

```python
    # Extract shop info from room metadata (backend sends a JSON string)
    metadata = {}
    if ctx.room.metadata:
        try:
            metadata = json.loads(ctx.room.metadata)
        except (json.JSONDecodeError, TypeError):
            logger.warning("invalid_room_metadata", raw=ctx.room.metadata)

    shop_id = metadata.get("shopId")
    call_sid = metadata.get("callSid") or ctx.room.name
    caller_phone = metadata.get("customerPhone")
```

- [ ] **Step 3: Verify**

```bash
cd "/Users/abdumajidrashidov/Desktop/Other Projects/gabby/agent" && python3 -m py_compile *.py && echo COMPILE-OK
python3 - << 'EOF'
import json
raw = '{"shopId":"6a55e3422c8850f18a6a7477","callSid":"v3:abc","customerPhone":"+447912345678"}'
metadata = json.loads(raw)
assert metadata.get("shopId") == "6a55e3422c8850f18a6a7477"
assert (metadata.get("callSid") or "room-x") == "v3:abc"
print("PARSE-OK")
EOF
```
Expected: `COMPILE-OK` then `PARSE-OK`. Also confirm by reading the file that the fallback path (`TEST_SHOP_ID` block, ~lines 376-406) is untouched.

- [ ] **Step 4: Commit**

```bash
git add agent/pizza_agent.py && git commit -m "fix(agent): parse LiveKit room metadata as JSON string"
```

---

### Task 2: Backend — modification SMS end to end

**Files:**
- Modify: `backend/src/services/sms.ts` (add method after `sendStatusUpdate`, before `sendCancellation`), `backend/src/queues/index.ts` (add processor after the `send-status-update` processor)

**Interfaces:**
- Consumes: `routes/orders.ts:664` already enqueues `smsQueue.add('send-modification', { orderId, changes })` where `changes` is a human-readable string (e.g. `"Items updated from 1 to 2, Total changed from £14.00 to £17.50"`).
- Produces: `SMSService.sendModification(orderId: string, changes?: string): Promise<void>`; Bull processor for job type `send-modification`.

- [ ] **Step 1: Add `sendModification` to `backend/src/services/sms.ts`**

Insert after the closing brace of `sendStatusUpdate`, matching the class's existing style:

```typescript
  /**
   * Send order modification notification to customer
   */
  static async sendModification(orderId: string, changes?: string): Promise<void> {
    try {
      const order = await Order.findById(orderId).populate('shopId');
      if (!order) {
        throw new Error('Order not found');
      }

      const shop = order.shopId as any;
      let message = `${shop.name}: Your order #${order.orderNumber} has been updated.`;

      if (changes) {
        message += ` ${changes}.`;
      }

      message += ` New total: £${order.total.toFixed(2)}.`;

      const smsProvider = getTelnyxSMSProvider();
      const result = await smsProvider.sendSMS({
        from: shop.phone,
        to: order.customerPhone,
        text: message,
      });

      if (!result.success) {
        throw new Error(result.error || 'Failed to send SMS');
      }

      logger.info('Modification SMS sent via Telnyx', {
        orderId,
        orderNumber: order.orderNumber,
        to: order.customerPhone,
        messageId: result.messageId,
      });
    } catch (error) {
      logger.error('Failed to send modification SMS', { orderId, error });
      throw error;
    }
  }
```

- [ ] **Step 2: Register the processor in `backend/src/queues/index.ts`**

Insert directly after the `smsQueue.process('send-status-update', ...)` block (which ends around line 188):

```typescript
smsQueue.process('send-modification', async (job) => {
  const { orderId, changes } = job.data;

  logger.info('Sending modification SMS', { orderId, jobId: job.id });

  try {
    await SMSService.sendModification(orderId, changes);
    return { orderId, status: 'sent' };
  } catch (error) {
    logger.error('SMS modification failed', { orderId, error });
    throw error;
  }
});
```

- [ ] **Step 3: Build**

Run: `cd backend && npm run build` — Expected: exit 0.

- [ ] **Step 4: Verify at the running surface**

Follow `.claude/skills/verify/SKILL.md`: start Mongo + Redis(6380) + backend(:3010). Then create a shop, create an order, and modify it:

```bash
curl -s -X POST http://localhost:3010/api/shops -H 'Content-Type: application/json' -d '{"name":"SMS Verify Shop","phone":"+447900000011","email":"v@e.com","ownerMobile":"+447900000012","menu":[{"id":"m1","name":"Margherita","category":"pizza","price":9.5,"available":true}]}'
# capture shop id → SHOP
curl -s -X POST http://localhost:3010/api/orders -H 'Content-Type: application/json' -d '{"shopId":"'$SHOP'","customerName":"T","customerPhone":"+447912345678","orderType":"collection","items":[{"name":"Margherita","quantity":1,"price":9.5}],"total":9.5}'
# capture order id → ORDER
curl -s -X PUT http://localhost:3010/api/orders/$ORDER/modify -H 'Content-Type: application/json' -H 'Authorization: Bearer verify-super-key' -d '{"items":[{"name":"Margherita","quantity":2,"price":9.5}]}'
```

Expected in the backend log: `Sending modification SMS` followed by `Failed to send modification SMS` whose error is the Telnyx config/API failure (`Telnyx configuration missing...` or an HTTP error) — NOT `Missing process handler for job type send-modification`. That proves the processor is wired and fails only at the external call. Tear the stack down afterwards per the skill.

- [ ] **Step 5: Commit**

```bash
git add backend/src/services/sms.ts backend/src/queues/index.ts && git commit -m "feat(backend): send modification SMS (processor + service method)"
```

---

### Task 3: Backend — Ed25519 webhook auth + room-failure hardening

**Files:**
- Create: `backend/src/middleware/telnyxWebhook.ts`
- Modify: `backend/src/index.ts:64` (raw-body capture), `backend/src/routes/webhooks.ts` (apply middleware; room-create failure path; outer catch → 200), `backend/src/providers/telnyx/TelnyxVoiceProvider.ts:239-273` and `backend/src/providers/telnyx/TelnyxSMSProvider.ts:136-169` (delete the dead, wrong-algorithm `verifyWebhookSignature` methods)

**Interfaces:**
- Produces: `telnyxWebhookAuth(req, res, next)` Express middleware and `verifyTelnyxSignature(publicKeyBase64, signatureBase64, timestamp, rawBody): boolean` exported from `backend/src/middleware/telnyxWebhook.ts`. Requires `(req as any).rawBody: Buffer` set by the `express.json` verify hook.
- Consumes: `process.env.TELNYX_PUBLIC_KEY` (base64 Ed25519 public key; optional — absent means verification disabled with a loud warning).

- [ ] **Step 1: Create `backend/src/middleware/telnyxWebhook.ts`**

```typescript
import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import logger from '../utils/logger';

// Node's crypto needs Ed25519 public keys in SPKI DER; Telnyx supplies the raw
// 32-byte key base64-encoded, so wrap it with the standard SPKI prefix.
const ED25519_SPKI_PREFIX = Buffer.from('302a300506032b6570032100', 'hex');

const TOLERANCE_SECONDS = 300;

export function verifyTelnyxSignature(
  publicKeyBase64: string,
  signatureBase64: string,
  timestamp: string,
  rawBody: Buffer
): boolean {
  try {
    const publicKey = crypto.createPublicKey({
      key: Buffer.concat([ED25519_SPKI_PREFIX, Buffer.from(publicKeyBase64, 'base64')]),
      format: 'der',
      type: 'spki',
    });
    const message = Buffer.concat([Buffer.from(`${timestamp}|`), rawBody]);
    return crypto.verify(null, message, publicKey, Buffer.from(signatureBase64, 'base64'));
  } catch (error) {
    logger.error('Telnyx signature verification error', { error });
    return false;
  }
}

export function telnyxWebhookAuth(req: Request, res: Response, next: NextFunction): void {
  const publicKey = process.env.TELNYX_PUBLIC_KEY;

  if (!publicKey) {
    logger.warn(
      'TELNYX_PUBLIC_KEY not set — webhook signature verification is DISABLED. Do not run in production without it.'
    );
    next();
    return;
  }

  const signature = req.headers['telnyx-signature-ed25519'];
  const timestamp = req.headers['telnyx-timestamp'];
  const rawBody = (req as any).rawBody as Buffer | undefined;

  if (typeof signature !== 'string' || typeof timestamp !== 'string' || !rawBody) {
    logger.warn('Telnyx webhook rejected: missing signature headers or raw body');
    res.status(401).json({ error: 'Invalid signature' });
    return;
  }

  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > TOLERANCE_SECONDS) {
    logger.warn('Telnyx webhook rejected: timestamp outside tolerance', { timestamp });
    res.status(401).json({ error: 'Invalid signature' });
    return;
  }

  if (!verifyTelnyxSignature(publicKey, signature, timestamp, rawBody)) {
    logger.warn('Telnyx webhook rejected: invalid signature');
    res.status(401).json({ error: 'Invalid signature' });
    return;
  }

  next();
}
```

- [ ] **Step 2: Capture the raw body in `backend/src/index.ts`**

Line 64, replace `app.use(express.json());` with:

```typescript
app.use(
  express.json({
    verify: (req, _res, buf) => {
      (req as any).rawBody = buf;
    },
  })
);
```

- [ ] **Step 3: Apply the middleware in `backend/src/routes/webhooks.ts`**

Add to imports: `import { telnyxWebhookAuth } from '../middleware/telnyxWebhook';`
Change both route registrations:
- line 16: `router.post('/telnyx/voice', async (…)` → `router.post('/telnyx/voice', telnyxWebhookAuth, async (…)`
- line 153: `router.post('/telnyx/sms', async (…)` → `router.post('/telnyx/sms', telnyxWebhookAuth, async (…)`

- [ ] **Step 4: Harden the room-create failure path (webhooks.ts:91-93)**

Replace:

```typescript
      } catch (error) {
        logger.error('Failed to create LiveKit room', { error, roomName });
      }
```

with:

```typescript
      } catch (error) {
        logger.error('Failed to create LiveKit room', { error, roomName });

        await voiceProvider.speak({
          callControlId,
          text: 'Sorry, we are having technical difficulties. Please call back in a few minutes.',
          language: 'en-GB',
        });

        setTimeout(async () => {
          await voiceProvider.hangupCall({ callControlId });
        }, 5000);

        res.status(200).json({ message: 'Room creation failed, call terminated' });
        return;
      }
```

- [ ] **Step 5: Outer catch returns 200 (webhooks.ts:146-149 and 193-196)**

In BOTH routes, replace the catch body:

```typescript
  } catch (error) {
    logger.error('Telnyx voice webhook error', { error });
    res.status(500).json({ error: 'Internal server error' });
  }
```

with (adjust the log message per route — `voice` / `SMS`):

```typescript
  } catch (error) {
    logger.error('Telnyx voice webhook error', { error });
    // 200 so Telnyx does not retry: voice events are real-time and a retry
    // seconds later is meaningless; failures are logged for investigation.
    res.status(200).json({ message: 'Event received (processing error logged)' });
  }
```

- [ ] **Step 6: Delete the dead HMAC `verifyWebhookSignature` methods**

Remove the entire method (including its doc comment) from BOTH `TelnyxVoiceProvider.ts` (~lines 239-273) and `TelnyxSMSProvider.ts` (~lines 136-169). Grep for callers first — there are none (verified 2026-07-14); if one appears, stop and report BLOCKED.

- [ ] **Step 7: Build** — `cd backend && npm run build` — Expected: exit 0.

- [ ] **Step 8: Verify signature enforcement at the running surface**

Start the stack per `.claude/skills/verify/SKILL.md`, but export a test public key first. Generate a keypair + signed payload:

```bash
node -e '
const crypto = require("crypto");
const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");
const rawPub = publicKey.export({ format: "der", type: "spki" }).subarray(-32).toString("base64");
const body = JSON.stringify({ data: { event_type: "call.hangup", payload: { call_control_id: "verify-test-1", from: "+447912345678", to: "+447900000011", direction: "incoming", state: "hangup" } } });
const ts = Math.floor(Date.now() / 1000).toString();
const sig = crypto.sign(null, Buffer.from(ts + "|" + body), privateKey).toString("base64");
console.log("PUB=" + rawPub); console.log("TS=" + ts); console.log("SIG=" + sig); console.log("BODY=" + body);
'
```

Start the backend with `TELNYX_PUBLIC_KEY=<PUB>` added to the env from the verify skill, then:

1. Valid signature → 200:
```bash
curl -s -o /dev/null -w '%{http_code}\n' -X POST http://localhost:3010/webhooks/telnyx/voice \
  -H 'Content-Type: application/json' -H "telnyx-timestamp: $TS" -H "telnyx-signature-ed25519: $SIG" -d "$BODY"
```
Expected: `200` (and a `Telnyx voice webhook received` log line).
2. Tampered body (append a space inside the JSON) with same signature → Expected: `401`.
3. Missing headers → Expected: `401`.
4. Restart backend WITHOUT `TELNYX_PUBLIC_KEY`, same request minus headers → Expected: `200` plus the DISABLED warning in the log.

Tear down afterwards.

- [ ] **Step 9: Commit**

```bash
git add backend/src/middleware/telnyxWebhook.ts backend/src/index.ts backend/src/routes/webhooks.ts backend/src/providers/telnyx/TelnyxVoiceProvider.ts backend/src/providers/telnyx/TelnyxSMSProvider.ts
git commit -m "feat(backend): enforce Ed25519 Telnyx webhook signatures, harden call failure paths"
```

---

### Task 4: Deploy config and docs sweep

**Files:**
- Modify: `docker-compose.prod.yml:56-58`, `docker-compose.staging.yml:56-58`, `.env.production.example:24-27`, `.env.staging.example:24-27`, `backend/.env.example:16-19`, `.github/workflows/README.md` (secrets list), `backend/src/types/index.ts:45-51`, `README.md`
- Delete: `backend/docs/TELNYX_QUICK_START.md` (superseded by the Task 5 runbook)

**Interfaces:** none consumed; Task 5's runbook references the env var names standardized here: `TELNYX_API_KEY`, `TELNYX_PUBLIC_KEY`, `TELNYX_PHONE_NUMBER`, `TELNYX_WEBHOOK_URL`.

- [ ] **Step 1: docker-compose.prod.yml and docker-compose.staging.yml** — in BOTH files replace the three lines

```yaml
      - TWILIO_ACCOUNT_SID=${TWILIO_ACCOUNT_SID}
      - TWILIO_AUTH_TOKEN=${TWILIO_AUTH_TOKEN}
      - TWILIO_PHONE_NUMBER=${TWILIO_PHONE_NUMBER}
```

with:

```yaml
      - TELNYX_API_KEY=${TELNYX_API_KEY}
      - TELNYX_PUBLIC_KEY=${TELNYX_PUBLIC_KEY}
      - TELNYX_PHONE_NUMBER=${TELNYX_PHONE_NUMBER}
      - TELNYX_WEBHOOK_URL=${TELNYX_WEBHOOK_URL}
```

- [ ] **Step 2: env examples** — in `.env.production.example`, `.env.staging.example`, and `backend/.env.example` replace the Twilio block (comment + 3 vars) with:

```
# Telnyx Configuration
TELNYX_API_KEY=your-telnyx-api-key
TELNYX_PUBLIC_KEY=your-telnyx-public-key-from-portal
TELNYX_PHONE_NUMBER=+447700900123
TELNYX_WEBHOOK_URL=https://your-domain.com/webhooks/telnyx
```

(keep each file's surrounding comment style; staging keeps its "separate test number recommended" note as `# Telnyx Configuration (separate test number recommended)`).

- [ ] **Step 3: `.github/workflows/README.md`** — replace the three `TWILIO_*` secret bullet lines with:

```
- `TELNYX_API_KEY` - Telnyx API key
- `TELNYX_PUBLIC_KEY` - Telnyx webhook public key
- `TELNYX_PHONE_NUMBER` - Telnyx phone number
```

- [ ] **Step 4: Delete the dead type** — remove the `TwilioVoiceWebhook` interface (types/index.ts:45-51). Grep `TwilioVoiceWebhook` across `backend/src` first — zero importers expected (verified 2026-07-14).

- [ ] **Step 5: Delete the superseded quick start** — `git rm backend/docs/TELNYX_QUICK_START.md`.

- [ ] **Step 6: README.md sweep** — `grep -n -i "twilio" README.md`, then for every hit apply the rule: swap the Twilio name/role for Telnyx without restructuring the document. Specifically: feature bullet "Twilio SIP trunking" → "Telnyx SIP trunking"; the architecture diagram's `Twilio SIP` / `Twilio SMS` boxes → `Telnyx SIP` / `Telnyx SMS`; the env-example block's `TWILIO_*` lines → the Telnyx block from Step 2; the "Configure Twilio" setup section → a short "Configure Telnyx" paragraph pointing to `docs/TELNYX_SETUP_RUNBOOK.md`; cost-table and stack-summary mentions → Telnyx. After editing: `grep -ci twilio README.md` returns 0.

- [ ] **Step 7: Build + verify**

```bash
cd backend && npm run build && cd .. \
  && grep -rn "TWILIO" docker-compose*.yml .env.*.example backend/.env.example .github/workflows/README.md README.md backend/src/ ; echo "grep-exit=$?"
```
Expected: build exit 0; the grep prints nothing (`grep-exit=1`).

- [ ] **Step 8: Commit**

```bash
git add -A && git commit -m "chore: point deploy config and docs at Telnyx, drop Twilio remnants"
```

---

### Task 5: Setup runbook

**Files:**
- Create: `docs/TELNYX_SETUP_RUNBOOK.md`

**Interfaces:**
- Consumes: env var names from Task 4; webhook paths `/webhooks/telnyx/voice` and `/webhooks/telnyx/sms`; the room-naming contract `order-{call_control_id}` from `webhooks.ts:76` and the SIP transfer target `sip:{roomName}@{LIVEKIT_SIP_TRUNK}` from `webhooks.ts:106`.

- [ ] **Step 1: Research the LiveKit-side SIP configuration before writing**

Use context7 (`/websites/docs_livekit_io` or resolve "LiveKit") to pin, from CURRENT docs: (a) how to create an inbound SIP trunk on LiveKit Cloud, (b) which dispatch-rule type routes an incoming SIP call into a room named by the SIP URI's user part (the requirement: a call transferred to `sip:order-abc123@<trunk>` must land in the EXISTING room `order-abc123`, preserving its metadata), and (c) the current `lk` CLI commands for both. If no dispatch-rule type routes into a pre-existing room by callee name, STOP and report BLOCKED with what the docs actually support — that changes the architecture and needs the controller's decision, not a silent workaround.

- [ ] **Step 2: Write `docs/TELNYX_SETUP_RUNBOOK.md`**

Structure (content per section written from Step 1 findings plus the fixed facts below — every step ends with the env var(s) it produces):

```markdown
# Telnyx + LiveKit Setup Runbook (UK)

Goal: from zero accounts to a live test call. Do the sections in order;
each step ends with the value you copy into an env file.

## 1. LiveKit Cloud
   - Create project → LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET
   - Enable SIP; create inbound trunk → note the SIP host (LIVEKIT_SIP_TRUNK,
     host only, no sip: prefix — the backend builds sip:order-<id>@<host>)
   - Create the dispatch rule [exact type + lk command from Step 1 research]
     so calls to order-<id>@<host> join the existing room order-<id>
## 2. Telnyx
   - Account + API key → TELNYX_API_KEY
   - Mission Control Portal → copy the Ed25519 public key → TELNYX_PUBLIC_KEY
   - Buy a UK number with Voice + SMS → TELNYX_PHONE_NUMBER
   - Call Control application: webhook URL https://<your-host>/webhooks/telnyx/voice
     (API v2, POST) → attach the number to it
   - Messaging profile: webhook URL https://<your-host>/webhooks/telnyx/sms
     → attach the number
   - SIP connection (FQDN) pointing at the LiveKit SIP host, for the transfer leg
## 3. AI services
   - Deepgram → DEEPGRAM_API_KEY; Cartesia → CARTESIA_API_KEY;
     Google AI Studio → GEMINI_API_KEY
## 4. Env assembly
   - backend/.env from backend/.env.example; agent/.env from agent/.env.example
   - IMPORTANT: the shop document's `phone` in Mongo must equal the Telnyx
     number in +44 E.164 form — the voice webhook looks shops up by dialed number
## 5. Local test before deploying
   - Tunnel (e.g. ngrok http 3000) → set the two Telnyx webhook URLs to the
     tunnel host; docker compose up; watch backend logs for signature-verified
     webhook receipt
## 6. Live test checklist
   1. Call the number → agent greets with the shop's name (proves metadata fix)
   2. Ask for the menu, order one pizza with postcode → order appears on dashboard
   3. Confirmation SMS arrives
   4. Call again, modify the order → modification SMS arrives (new total)
   5. Cancel via dashboard → cancellation SMS arrives
   6. Hang-up → CallLog completed, LiveKit room deleted (backend logs)
```

Fill every bracketed item with the researched specifics; no placeholders may remain.

- [ ] **Step 3: Verify** — read the finished runbook checking: every env var used by the code (`TELNYX_API_KEY`, `TELNYX_PUBLIC_KEY`, `TELNYX_PHONE_NUMBER`, `TELNYX_WEBHOOK_URL`, `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `LIVEKIT_SIP_TRUNK`, `GEMINI_API_KEY`, `DEEPGRAM_API_KEY`, `CARTESIA_API_KEY`) is produced by exactly one runbook step; the webhook paths match `webhooks.ts`; the dispatch-rule section cites the LiveKit doc page it was pinned from.

- [ ] **Step 4: Commit**

```bash
git add docs/TELNYX_SETUP_RUNBOOK.md && git commit -m "docs: Telnyx + LiveKit from-zero setup runbook"
```
