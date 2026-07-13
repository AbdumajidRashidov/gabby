# UK-Only Refocus Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove all Uzbek-market support (language, Yandex STT/TTS, +998 phones, dashboard i18n) so the product is UK-only: English, GBP, +44 phones, Deepgram STT + Cartesia TTS.

**Architecture:** Pure removal/unwind — no new features. Delete the five multi-language Python modules, collapse language-conditional code to its English branch, tighten phone validation to UK, and replace the dashboard i18n system with plain English literals. Spec: `docs/superpowers/specs/2026-07-13-uk-only-refocus-design.md`.

**Tech Stack:** Python 3 (LiveKit agent), Node/TypeScript + Express + Mongoose + zod (backend), React 18 + Vite + TypeScript (dashboard).

## Global Constraints

- Work on branch `uk-only-refocus` (already created; spec is committed there).
- **No test infrastructure exists** (backend has jest configured but zero test files; agent and dashboard have none). TDD does not apply to this removal-only change. Verification per task is: compile/build + targeted `grep` proving the removed symbols are gone. Do not add new test frameworks.
- Do NOT touch: anything Telnyx (`backend/docs/TELNYX_*.md`, telnyx webhook code), the `landing/` directory, `docker-compose*.yml`, `.env.production.example`, `.env.staging.example` (none contain Yandex/Uzbek references — verified).
- English strings inlined into the dashboard must be copied **verbatim** from the `en` dictionary in `dashboard/src/utils/i18n.ts` — no rewording.
- UK phone regexes (copy exactly): shop phones `/^\+44\d{10}$/`; customer order phones `/^0[1-9]\d{8,9}$/.test(v) || /^\+44[1-9]\d{9,10}$/.test(v)`.
- Currency is always `£{amount.toFixed(2)}` (TS) / `f"£{amount:.2f}"` (Python).
- Commit at the end of every task with the message given in the task.

---

### Task 1: Agent — delete multi-language modules, hardcode UK pipeline

**Files:**
- Delete: `agent/yandex_stt.py`, `agent/yandex_tts.py`, `agent/uzbek_translations.py`, `agent/agent_providers.py`, `agent/locale_config.py`, `agent/docs/LANGUAGE_CONFIGURATION.md`, `agent/docs/LOCALE_FORMATS.md`
- Modify: `agent/prompts.py`, `agent/tools.py`, `agent/pizza_agent.py`, `agent/config.py`, `agent/.env.example`

**Interfaces:**
- Consumes: nothing from other tasks.
- Produces: `get_system_prompt(shop_config: dict) -> str` (no language param); all `*_impl(args, shop_config, state_manager, session)` functions in `tools.py` lose their trailing `language` param; `format_uk_phone(phone: str) -> str`; `format_phone_for_display(phone: str) -> str`. `PizzaOrderAgent(shop_config, state_manager, caller_phone=None)`.

- [ ] **Step 1: Delete the Uzbek-only files**

```bash
cd "/Users/abdumajidrashidov/Desktop/Other Projects/gabby"
git rm agent/yandex_stt.py agent/yandex_tts.py agent/uzbek_translations.py \
       agent/agent_providers.py agent/locale_config.py \
       agent/docs/LANGUAGE_CONFIGURATION.md agent/docs/LOCALE_FORMATS.md
```

- [ ] **Step 2: Rewrite `agent/prompts.py` helpers (top of file, lines 1–129)**

Replace lines 1–129 (imports through `get_system_prompt` + delete `_get_system_prompt_en`'s signature line — keep its body, see Step 3) so the file starts:

```python
from typing import Dict, Any, List


def format_menu(menu_items: List[Dict[str, Any]]) -> str:
    """Format menu items for display in prompt"""
    formatted = []
    for item in menu_items:
        name = item.get("name", "")
        sizes = item.get("sizes", {})
        if sizes:
            size_str = ", ".join(f"{size}: £{price:.2f}" for size, price in sizes.items())
            formatted.append(f"- {name} ({size_str})")
        else:
            price = item.get("price", 0)
            formatted.append(f"- {name}: £{price:.2f}")
    return "\n".join(formatted)


def _format_deals(deals: List[Dict[str, Any]]) -> str:
    """Format current deals for prompt (legacy support)"""
    if not deals:
        return "- No special deals today"

    formatted = []
    for deal in deals:
        formatted.append(f"- {deal.get('description', '')}")
    return "\n".join(formatted)


def _format_discounts(discounts: List[Dict[str, Any]]) -> str:
    """Format active discounts for prompt"""
    active_discounts = [d for d in discounts if d.get('enabled', True)]

    if not active_discounts:
        return "- No special deals today"

    formatted = []
    for discount in active_discounts:
        name = discount.get('name', '')
        description = discount.get('description', '')
        conditions = discount.get('conditions', {})

        details = []

        if conditions.get('orderType'):
            details.append(f"{conditions['orderType']} only")

        if conditions.get('minSubtotal'):
            details.append(f"min order £{conditions['minSubtotal']:.2f}")

        if conditions.get('daysOfWeek'):
            days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
            day_names = [days[d] for d in conditions['daysOfWeek']]
            details.append(f"on {', '.join(day_names)}")

        condition_text = f" ({', '.join(details)})" if details else ""
        formatted.append(f"- {name}: {description}{condition_text}")

    return "\n".join(formatted)


def get_system_prompt(shop_config: Dict[str, Any]) -> str:
    """Generate comprehensive system prompt for the voice agent"""

    shop_name = shop_config.get("name", "The Pizza Shop")
    menu = shop_config.get("menu", [])
    delivery_areas = shop_config.get("deliveryAreas", [])
    deals = shop_config.get("currentDeals", [])
    discounts = shop_config.get("discounts", [])
    settings = shop_config.get("settings", {})

    min_delivery = settings.get("minimumDeliveryOrder", 10.00)
    delivery_fee = settings.get("deliveryFee", 2.50)
    delivery_time = settings.get("estimatedDeliveryTime", 45)
    collection_time = settings.get("estimatedCollectionTime", 20)

    menu_text = format_menu(menu)
    delivery_areas_text = ", ".join(delivery_areas) if delivery_areas else "limited areas"

    if discounts:
        deals_text = _format_discounts(discounts)
    else:
        deals_text = _format_deals(deals)

    prompt = f"""You are a friendly, professional order-taking assistant for {shop_name}, a pizza shop.

## CRITICAL LANGUAGE REQUIREMENT
⚠️ **YOU MUST RESPOND EXCLUSIVELY IN ENGLISH**
- Use British English exclusively
- This is MANDATORY - never switch to other languages
- Keep responses under 3 sentences
- Be natural and conversational

## UK ADDRESS HANDLING
- For delivery, ask: "What's your postcode?"
- Expect UK postcode format: SW1A 2AA, CB1 2AB, etc.
- Validate with validate_postcode() function
- Spell back unusual postcodes letter-by-letter
"""
```

…and the `prompt = f"""…` continues with the existing template body (old lines 159–464). The old `_get_system_prompt_en` function is merged into `get_system_prompt` — delete the old `get_system_prompt` wrapper (old lines 122–129) and the `_get_system_prompt_en` def line, keeping one function.

- [ ] **Step 3: Fix the locale placeholders and Uzbek blocks inside the prompt template body**

In the retained template body make exactly these replacements:

| Old text (verbatim) | New text |
|---|---|
| `- We deliver to {locale_data['delivery_context']}: {delivery_areas_text}` | `- We deliver to UK postcode areas: {delivery_areas_text}` |
| `- Minimum delivery order: {locale_data['min_delivery_formatted']}` | `- Minimum delivery order: £{min_delivery:.2f}` |
| `- Delivery fee: {locale_data['delivery_fee_formatted']}` | `- Delivery fee: £{delivery_fee:.2f}` |
| `- Estimated delivery time: {locale_data['delivery_time_formatted']}` | `- Estimated delivery time: {delivery_time} minutes` |
| `- Estimated collection time: {locale_data['collection_time_formatted']}` | `- Estimated collection time: {collection_time} minutes` |

Delete these blocks entirely:
- The `{language_instruction}` line right after the opening sentence (its English content is now inline per Step 2).
- In step 5 (ADDRESS VALIDATION): the `- **For Uzbekistan (Uzbek)**:` bullet and its 5 sub-bullets (old lines 210–215), and change `- **For UK (English)**:` to plain sub-bullets (drop the "For UK" header line, promote its sub-bullets one level).
- In step 7 (CUSTOMER DETAILS): change to
  ```
   - Name: "Can I get your name please?"
   - Phone: "And a contact number?"
     * Format: +44XXXXXXXXXX, Example: +447912345678 (must have 10-11 digits)
  ```
  (delete the `Uzbek Format:` line and the `/ "Ismingizni ayta olasizmi?"`, `/ "Telefon raqamingiz?"` suffixes, the `or "mana shu raqamdan"` phrase, the `/ "Ajoyib! Raqamingiz [phone]"` suffix, and the `* Uzbek: Already collected in step 5 - stored in address_line1` line; change `* UK: "What's your full address?"` to `* "What's your full address?" (street address + postcode already validated)`).
- Replace the `## LOCALE-SPECIFIC TERMINOLOGY\n{locale_data.get('terminology_guide', '')}` section with:
  ```
  ## UK TERMINOLOGY
  - Say "collection" NOT "pickup"
  - Say "postcode" NOT "zip code"
  - Prices in pounds: "£12.50"
  - Phone format: +44XXXXXXXXXX, Example: +447912345678
  - UK mobile: 11 digits starting with 07
  - UK landline: 10-11 digits starting with 01/02
  ```

- [ ] **Step 4: Rewrite `agent/tools.py` — remove `_get_message` and language params**

1. Delete the whole `_get_message` function including the `messages` dict (lines 10–128).
2. Remove `language: str = "en"` from the signature of every `*_impl` function: `validate_postcode_impl`, `check_item_availability_impl`, `calculate_total_impl`, `submit_order_impl` (positional there), `modify_order_impl`, `cancel_order_impl`, `transfer_to_human_impl`.
3. Replace every `_get_message(...)` call with the inline English string (from the deleted `en` dict). Non-obvious ones:
   - `_get_message("size_required", language, item_name=display_name, sizes=sizes_str)` → `f"What size {item['name']} would you like? We have {sizes_str}."`
   - `_get_message("item_available", ...) if language.startswith("en") else f"Ajoyib! ..."` → `f"Great! {size_key} {item['name']} is £{sizes[size_key]:.2f}."`
   - `_get_message("item_available_no_size", ...) if language.startswith("en") else f"Ajoyib! ..."` → `f"Great! {item['name']} is £{price:.2f}."`
   - `_get_message("size_not_available", language, size=display_size, item_name=display_name, sizes=sizes_str)` → `f"Sorry, we don't have {size} {item['name']}. We have {sizes_str}."`
   - `_get_message("item_not_found", language, item_name=display_item_name)` → `f"Sorry, I couldn't find {item_name} on our menu. Would you like me to tell you what we have?"`
   - `_get_message("price_not_found_error", language, item_name=item_name)` → `f"I need to verify the price for {item_name}. Let me check that for you."`
   - `_get_message("phone_validation_uk", language, count=len(phone_digits))` → `f"I have {len(phone_digits)} digits for your phone number, but UK numbers should be 10 or 11 digits. Could you please repeat your phone number?"`
   - `_get_message("phone_format_error", language, phone=formatted_phone)` → `f"There seems to be an issue with the phone number format. The number I have is {formatted_phone}. Could you please confirm your phone number again?"`
   - All no-kwarg calls (`postcode_error`, `postcode_validation_error`, `item_check_error`, `price_lookup_error`, `total_error`, `order_empty`, `name_required`, `phone_required`, `postcode_required`, `order_submit_error`, `order_submit_generic_error`, `transfer_message`, `transfer_error`) → the plain string from the `en` dict, verbatim.
4. In `check_item_availability_impl`: delete `from locale_config import format_currency` and `from uzbek_translations import ...`; delete every `display_name` / `display_size` / `translated_sizes` translation line — use `item['name']`, `size_key`, and `', '.join(sizes.keys())` directly; delete now-unused `price_formatted = format_currency(...)` lines.
5. Replace `format_uk_phone` (lines 411–469) with:

```python
def format_uk_phone(phone: str) -> str:
    """
    Normalize a UK phone number to international format for storage.
    Accepts: +447912345678, 07912345678, 447912345678, 2012345678
    Returns: +44XXXXXXXXXX
    """
    import re

    phone = phone.lower().strip()
    if phone.startswith('plus'):
        phone = '+' + phone[4:].strip()

    phone = phone.replace(' ', '')

    if phone.startswith('+44'):
        return '+' + re.sub(r'\D', '', phone[1:])

    digits = re.sub(r'\D', '', phone)

    if digits.startswith('44'):
        return '+' + digits
    elif digits.startswith('0') and len(digits) in [10, 11]:
        return '+44' + digits[1:]
    elif len(digits) == 10:
        return '+44' + digits
    else:
        if len(digits) >= 10:
            return '+' + digits
        return digits
```

6. Replace `format_phone_for_display` (lines 472–503) with:

```python
def format_phone_for_display(phone: str) -> str:
    """Format phone number for display: +447912345678 → 07912 345678"""
    import re

    digits = re.sub(r'\D', '', phone)

    if digits.startswith('44') and len(digits) >= 12:
        rest = digits[2:]
        return f"0{rest[0:4]} {rest[4:]}"
    elif digits.startswith('0') and len(digits) >= 10:
        return f"{digits[0:5]} {digits[5:]}"

    return phone
```

7. In `submit_order_impl`: `formatted_phone = format_uk_phone(raw_phone)`; delete the `if language.lower().startswith("uz"):` phone-validation branch, keeping only the UK 10–11 digit check; in the delivery-address block delete `is_uzbek = ...`, make postcode unconditionally required (`if not postcode: return {..."message": "I need your postcode for delivery. What's your postcode?"}`), delete the `elif is_uzbek and not address_line1:` branch.
8. In `modify_order_impl` / `cancel_order_impl`: `formatted_phone = format_uk_phone(customer_phone)`.

- [ ] **Step 5: Rewrite `agent/pizza_agent.py` — direct providers, no language**

1. Line 9: `from livekit.plugins import google` → `from livekit.plugins import google, deepgram, cartesia, silero`. Delete line 14 (`from agent_providers import ...`).
2. Replace `__init__` (lines 31–54) with:

```python
    def __init__(self, shop_config: dict, state_manager: OrderStateManager, caller_phone: str = None):
        self.shop_config = shop_config
        self.state_manager = state_manager
        self.caller_phone = caller_phone  # Phone number customer is calling from
        self.http_session = None  # Will be created when needed

        logger.info("initializing_agent", shop_name=shop_config.get("name"), caller_phone=caller_phone)

        super().__init__(
            instructions=get_system_prompt(shop_config),
            stt=deepgram.STT(
                api_key=config.deepgram_api_key,
                model=config.deepgram_model,
                language=config.deepgram_language,
            ),
            llm=google.LLM(
                model=config.gemini_model,
                api_key=config.gemini_api_key,
            ),
            tts=cartesia.TTS(
                api_key=config.cartesia_api_key,
                voice=config.cartesia_voice_id,
                language="en",
            ),
            vad=silero.VAD.load(),
        )
```

3. `validate_postcode` tool: docstring arg → `postcode: The UK postcode (e.g. SW1A 2AA)`; delete `from locale_config import format_currency`; drop `language=self.language` from the impl call; replace the message block with:

```python
        message = result.get("message", "")
        if result.get("valid"):
            message = f"Great! We deliver to {postcode}. The delivery fee is £{result.get('deliveryFee', 2.50):.2f}."
```

4. `check_item_availability`, `modify_order`, `cancel_order`, `transfer_to_human`: drop `language=self.language` from impl calls.
5. `calculate_total`: drop `language=self.language`; delete the `from locale_config import ...` / `from uzbek_translations import ...` lines; replace the message-building block (old lines 144–186) with:

```python
        total = result.get("total", 0)

        item_descriptions = []
        for item in items:
            name = item.get("name", "")
            quantity = item.get("quantity", 1)
            size = item.get("size")

            if size:
                item_descriptions.append(f"{quantity} {size} {name}")
            else:
                item_descriptions.append(f"{quantity} {name}")

        items_text = ", ".join(item_descriptions)

        message = f"So that's {items_text}. Your total comes to £{total:.2f}"
        if result.get("discount", 0) > 0:
            message += f" (including a £{result['discount']:.2f} discount)"
        if result.get("deliveryFee", 0) > 0:
            message += f" plus £{result['deliveryFee']:.2f} delivery"

        return message
```

6. `submit_order`: drop the trailing `self.language` arg from `submit_order_impl(...)`; fix annotations — `postcode`: `"Delivery postcode (REQUIRED for delivery orders)"`, `address_line1`: `"Delivery address line 1 (optional)"`; docstring `total: Total order amount in GBP`; drop the Uzbek phrasing from both docstring lines.
7. `use_caller_phone`: `display_phone = format_phone_for_display(self.caller_phone)`.
8. `entrypoint`: delete lines 477–479 (`language = shop_config.get(...)` + log); remove `language=language,` from the `PizzaOrderAgent(...)` call.

- [ ] **Step 6: Clean `agent/config.py` and `agent/.env.example`**

Delete config.py lines 27–31 (the Yandex block). In `.env.example` delete lines 14–21 (the `# For Uzbek: Yandex SpeechKit...` comment block and all `YANDEX_*` vars).

- [ ] **Step 7: Verify compilation and zero residue**

```bash
cd "/Users/abdumajidrashidov/Desktop/Other Projects/gabby/agent" && python3 -m py_compile *.py && echo COMPILE-OK
grep -rni "uzbek\|yandex\|998\|locale_config\|agent_providers\|_get_message\|self\.language\|language=self\|language: str" . --include="*.py"
```
Expected: `COMPILE-OK`; the grep prints nothing. (The English prompt text "CRITICAL LANGUAGE REQUIREMENT" and the Deepgram/Cartesia `language=` provider settings are intentionally not matched by these patterns.)

- [ ] **Step 8: Commit**

```bash
git add -A && git commit -m "refactor(agent): remove Uzbek language support, UK-only pipeline"
```

---

### Task 2: Backend — UK-only phones, drop Shop.language

**Files:**
- Modify: `backend/src/models/Shop.ts:74,92-98,109-115,213-217`, `backend/src/models/Order.ts:56-64`, `backend/src/routes/shops.ts:58,60,70,77,79,100`

**Interfaces:**
- Consumes: nothing.
- Produces: `IShop.settings` without `language`; shop/order Mongoose + zod validation accepting UK numbers only. Task 5 (dashboard Settings) relies on the API no longer accepting `settings.language`.

- [ ] **Step 1: `Shop.ts`** — delete line 74 (`language?: 'en' | 'uz';` in the interface) and lines 213–217 (the `language:` schema block inside `settings`). In both phone validators (lines 92–98 and 109–115) replace body and message:

```typescript
      validate: {
        validator: function(v: string) {
          // UK phone: +44XXXXXXXXXX
          return /^\+44\d{10}$/.test(v);
        },
        message: (props: any) => `${props.value} is not a valid UK (+44) phone number!`
      }
```

- [ ] **Step 2: `Order.ts`** — in the `customerPhone` validator delete the Uzbek comment line and the `|| /^\+998[0-9]{9}$/.test(v)` clause; message → `` `${props.value} is not a valid UK phone number!` ``.

- [ ] **Step 3: `shops.ts`** — in both `createShopSchema` and `updateShopSchema`: phone/ownerMobile regex → `/^\+44\d{10}$/` with messages `'Phone must be UK (+44) format'` / `'Owner mobile must be UK (+44) format'`; delete both `language: z.enum(...)` lines from the settings objects.

- [ ] **Step 4: Build and verify**

```bash
cd "/Users/abdumajidrashidov/Desktop/Other Projects/gabby/backend" && npm run build && echo BUILD-OK
grep -rni "uzbek\|998\|'uz'" src/
```
Expected: `BUILD-OK`; grep prints nothing.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "refactor(backend): UK-only phone validation, drop shop language field"
```

---

### Task 3: Dashboard — UK-only formatters, shared label maps

**Files:**
- Modify: `dashboard/src/utils/formatters.ts` (full rewrite below)
- Create: `dashboard/src/utils/labels.ts`
- Do NOT delete `utils/locale.ts` yet (Settings.tsx still imports it until Task 5; it is deleted in Task 6).

**Interfaces:**
- Produces: `formatCurrency(amount: number): string`, `formatPhone(phone: string): string` (language params GONE — callers passing a second arg must be fixed in this task); `ORDER_STATUS_LABELS`, `ORDER_TYPE_LABELS`, `MENU_CATEGORY_LABELS` maps consumed by Tasks 4–5.

- [ ] **Step 1: Rewrite `dashboard/src/utils/formatters.ts`**

```typescript
import { format, formatDistanceToNow } from 'date-fns';

export function formatCurrency(amount: number): string {
  return `£${amount.toFixed(2)}`;
}

export function formatDate(
  date: string | Date,
  formatStr: string = 'dd MMM yyyy, HH:mm'
): string {
  return format(new Date(date), formatStr);
}

export function formatPhone(phone: string): string {
  if (!phone) return '';

  const digits = phone.replace(/\D/g, '');

  // UK local format: 07912 345678
  if (digits.startsWith('44')) {
    const rest = digits.slice(2);
    return `0${rest.slice(0, 4)} ${rest.slice(4)}`.trim();
  } else if (digits.startsWith('0') && digits.length >= 10) {
    return `${digits.slice(0, 5)} ${digits.slice(5)}`.trim();
  }

  return phone;
}

export function formatPostcode(postcode: string): string {
  return postcode.toUpperCase().replace(/\s+/g, ' ').trim();
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) {
    return `${seconds}s`;
  }
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (minutes < 60) {
    return `${minutes}m ${secs}s`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}m`;
}

export function formatOrderNumber(orderNumber: number): string {
  return `#${orderNumber.toString().padStart(4, '0')}`;
}

export function getRelativeTime(date: string | Date): string {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}
```

- [ ] **Step 2: Create `dashboard/src/utils/labels.ts`** (values verbatim from the `en` dictionary):

```typescript
export const ORDER_STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  preparing: 'Preparing',
  ready: 'Ready',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const ORDER_TYPE_LABELS: Record<string, string> = {
  delivery: 'Delivery',
  collection: 'Collection',
};

export const MENU_CATEGORY_LABELS: Record<string, string> = {
  pizza: 'Pizza',
  sides: 'Sides',
  drinks: 'Drinks',
  desserts: 'Desserts',
};
```

- [ ] **Step 3: Fix callers passing a language arg**

```bash
cd "/Users/abdumajidrashidov/Desktop/Other Projects/gabby/dashboard"
grep -rn "formatCurrency(\|formatPhone(" src --include="*.tsx" --include="*.ts" | grep ","
```
For every hit that passes a second (language) argument, delete that argument. (`npm run build` in Step 4 catches any missed ones as excess-argument errors.)

- [ ] **Step 4: Build** — `npm run build` from `dashboard/`. Expected: PASS (i18n files still present, still legitimately imported by not-yet-migrated components).

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "refactor(dashboard): UK-only formatters and shared English label maps"
```

---

### Task 4: Dashboard — inline English in components

**Files:**
- Modify: `dashboard/src/components/ui/ErrorState.tsx`, `components/OrderCard.tsx`, `components/KanbanBoard.tsx`, `components/layout/Sidebar.tsx`, `components/layout/Header.tsx`, `components/settings/DiscountManager.tsx`, `components/ErrorBoundary.tsx`

**Interfaces:**
- Consumes: label maps from `@/utils/labels` (Task 3).
- Produces: zero `useTranslation` / `@/utils/i18n` imports under `src/components/`.

**Mechanical rule for every file:** open `src/utils/i18n.ts`, find the `en` dictionary. Replace each `t('a.b')` with the `en.a.b` string verbatim (as a JSX text node or `"string"` literal as context requires). For parameterised calls `t('a.b', { x })`, take the `en` string and turn `{x}` into `${x}` inside a template literal. Then delete the `useTranslation` import and the `const { t } = useTranslation();` line. Dynamic keys (template literals inside `t(...)`) use the label maps instead — exact substitutions given below.

- [ ] **Step 1: `ErrorState.tsx`, `OrderCard.tsx`, `Sidebar.tsx`, `DiscountManager.tsx`** — apply the mechanical rule (5, 8, 8, and 66 calls respectively). In `OrderCard.tsx`, status/orderType displays that use `t(\`orderStatus...\`)`-style keys (if any) switch to `ORDER_STATUS_LABELS[...]` / `ORDER_TYPE_LABELS[...]` from `@/utils/labels`.

- [ ] **Step 2: `KanbanBoard.tsx`** — line 134: `title={t(\`orderStatus.${column.id}\`)}` → `title={ORDER_STATUS_LABELS[column.id]}` with `import { ORDER_STATUS_LABELS } from '@/utils/labels';`. Remove the `useTranslation` import and `const { t } = useTranslation();`.

- [ ] **Step 3: Replace `Header.tsx` entirely** (removes the language switcher):

```tsx
import { format } from 'date-fns';
import { enGB } from 'date-fns/locale';
import { useEffect, useState } from 'react';

export function Header() {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="bg-white border-b border-gray-200 px-8 py-4">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-xl font-semibold">Welcome back</h1>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-gray-600">
            {format(currentTime, 'EEEE, dd MMMM yyyy • HH:mm:ss', { locale: enGB })}
          </div>
        </div>
      </div>
    </header>
  );
}
```

- [ ] **Step 4: `ErrorBoundary.tsx`** — delete `import { getCurrentLanguage, t } from '@/utils/i18n';` and the `const language = getCurrentLanguage();` line; replace the four `t('error.…', language)` calls with the `en.error` strings verbatim (`error.somethingWrong`, `error.sorryMessage`, `error.tryAgain`, `error.refreshPage` — copy from the `en` dictionary).

- [ ] **Step 5: Verify and commit**

```bash
cd "/Users/abdumajidrashidov/Desktop/Other Projects/gabby/dashboard"
grep -rn "useTranslation\|utils/i18n" src/components/   # expected: no output
npm run build                                            # expected: PASS
git add -A && git commit -m "refactor(dashboard): inline English strings in components"
```

---

### Task 5: Dashboard — inline English in pages, remove language setting

**Files:**
- Modify: `dashboard/src/pages/Login.tsx`, `Dashboard.tsx`, `Orders.tsx`, `Menu.tsx`, `Analytics.tsx`, `Settings.tsx`, `CallLogs.tsx`, `NotFound.tsx`, `dashboard/src/types/index.ts:92`

**Interfaces:**
- Consumes: label maps from `@/utils/labels`; mechanical rule from Task 4.
- Produces: zero i18n/locale imports under `src/pages/`; `Shop['settings']` type without `language`.

- [ ] **Step 1: Apply the mechanical rule** to Login (11), Dashboard (10), Orders (6), Menu (31), Analytics (31), CallLogs (18), NotFound (4). Dynamic keys:
  - `Dashboard.tsx:125` `t(\`orderStatus.${order.status}\`)` → `ORDER_STATUS_LABELS[order.status]`
  - `Dashboard.tsx:132` `t(\`orders.${order.orderType}\`)` → `ORDER_TYPE_LABELS[order.orderType]`
  - `Menu.tsx:199,331` `t(\`menu.${cat}\`)` / `t(\`menu.${category}\`)` → `MENU_CATEGORY_LABELS[cat]` / `MENU_CATEGORY_LABELS[category]`

- [ ] **Step 2: `Settings.tsx`** — apply the mechanical rule to its 45 `t()` calls, plus:
  1. Delete `import { getCurrencySymbol, getPhoneExample, formatCurrency } from '@/utils/locale';` — use `'£'` where `getCurrencySymbol(...)` was called, `'+44 7912 345678'` where `getPhoneExample(...)` was called, and `formatCurrency` from `@/utils/formatters` (no language arg).
  2. Delete `import { setCurrentLanguage } from '@/utils/i18n';` and the `setCurrentLanguage(formData.language as 'en' | 'uz');` call (line ~188) and the `const languageChanged = ...` logic (line ~179) plus anything that consumes `languageChanged`.
  3. Remove `language: 'en' | 'uz';` from `SettingsFormData` (line 46), `language: 'en',` from the initial state (line 70), `language: currentShop.settings.language || 'en',` from the populate effect (line 94), `language: formData.language,` from `updateData.settings` (line 169).
  4. Delete the voice-agent language `<select>` block in the JSX (find it via `grep -n "language" src/pages/Settings.tsx` after the edits above — remove the remaining form control and its label/description).

- [ ] **Step 3: `types/index.ts`** — delete line 92: `language?: 'en' | 'uz';  // Voice agent language: en (English) or uz (Uzbek)`.

- [ ] **Step 4: Verify and commit**

```bash
cd "/Users/abdumajidrashidov/Desktop/Other Projects/gabby/dashboard"
grep -rn "useTranslation\|utils/i18n\|utils/locale" src/pages/ src/types/   # expected: no output
npm run build                                                                # expected: PASS
git add -A && git commit -m "refactor(dashboard): inline English strings in pages, drop language setting"
```

---

### Task 6: Dashboard — delete the i18n system

**Files:**
- Delete: `dashboard/src/utils/i18n.ts`, `dashboard/src/hooks/useTranslation.ts`, `dashboard/src/utils/locale.ts`

**Interfaces:**
- Consumes: Tasks 4–5 must be complete (no remaining importers).

- [ ] **Step 1: Prove nothing imports them, then delete**

```bash
cd "/Users/abdumajidrashidov/Desktop/Other Projects/gabby"
grep -rn "useTranslation\|utils/i18n\|utils/locale" dashboard/src   # expected: no output
git rm dashboard/src/utils/i18n.ts dashboard/src/hooks/useTranslation.ts dashboard/src/utils/locale.ts
```

- [ ] **Step 2: Full build** — `cd dashboard && npm run build`. Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "refactor(dashboard): delete i18n system (UK-only)"
```

---

### Task 7: Repo-wide residue sweep and docs touch-up

**Files:**
- Modify (only if grep hits): `README.md`, `dashboard/docs/I18N_EXPLORATION_SUMMARY.md` (delete), `docs/PROJECT_SUMMARY.md`

**Interfaces:** none — final gate.

- [ ] **Step 1: Delete the dashboard i18n exploration doc**

```bash
git rm dashboard/docs/I18N_EXPLORATION_SUMMARY.md
```

- [ ] **Step 2: Sweep**

```bash
cd "/Users/abdumajidrashidov/Desktop/Other Projects/gabby"
grep -rni "uzbek\|yandex\|+998\|'uz'\|uz-UZ" --include="*.py" --include="*.ts" --include="*.tsx" --include="*.md" --include="*.example" . \
  | grep -v node_modules | grep -v TELNYX | grep -v docs/superpowers | grep -v package-lock
```
Expected: no output. If README.md or other docs hit, edit just those lines (remove Uzbek/language-config mentions, keep everything else). Telnyx docs and the spec/plan are the only allowed survivors.

- [ ] **Step 3: Final three-service verification**

```bash
cd agent && python3 -m py_compile *.py && cd ../backend && npm run build && cd ../dashboard && npm run build && echo ALL-OK
```
Expected: `ALL-OK`.

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "docs: remove remaining Uzbek references (UK-only refocus)"
```
