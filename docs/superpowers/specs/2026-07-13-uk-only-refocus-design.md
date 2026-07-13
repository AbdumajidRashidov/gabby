# UK-Only Refocus: Remove Uzbek Market Support

**Date:** 2026-07-13
**Status:** Approved

## Goal

Remove all Uzbek-market support from the codebase. The product is UK-only:
English language, GBP currency, +44 phone numbers, Deepgram STT + Cartesia TTS.
The decision is a full rip-out — delete both the Uzbek content and the
multi-language machinery that existed only to support it.

## Scope decisions (confirmed with owner)

- **Full rip-out**, not "keep i18n shell" or "disable but keep code".
- **Cleanup only** — after removal, verify builds and stop. Next work stream
  (e.g. finishing the Telnyx migration) is decided separately.
- **Telnyx stays untouched.** The Twilio→Telnyx migration was driven by ~95%
  cost savings, not the Uzbek market, so its partial code and docs are out of
  scope for this removal.

## Changes by service

### Agent (Python) — largest cut

Delete outright (exist only for Uzbek / multi-language support):

- `agent/yandex_stt.py` (Yandex SpeechKit STT)
- `agent/yandex_tts.py` (Yandex SpeechKit TTS)
- `agent/uzbek_translations.py` (item-name translation for TTS pronunciation)
- `agent/agent_providers.py` (language-based STT/TTS factory)
- `agent/locale_config.py` (en/uz locale configs, currency/phone formats)
- `agent/docs/LANGUAGE_CONFIGURATION.md`
- `agent/docs/LOCALE_FORMATS.md`

Unwind plumbing:

- `pizza_agent.py`: remove the `language` constructor param and shop-language
  detection; construct Deepgram STT, Cartesia TTS, and Silero VAD directly.
  Remove Uzbek branches in tool wrappers (postcode district handling,
  currency phrasing).
- `prompts.py`: remove `language` params, `_get_language_instruction()`, and
  `uzbek_translations` / `locale_config` imports. Currency formatting becomes
  a plain `£{price:.2f}`.
- `tools.py`: collapse the `_get_message(key, language)` indirection back to
  plain English strings; remove `language` params from tool functions.
- `config.py`: remove `yandex_api_key`, `yandex_iam_token`,
  `yandex_folder_id`, `yandex_voice_id`.
- `agent/.env.example`: remove the Yandex block.

### Backend (Node/TypeScript) — surgical

- `src/models/Shop.ts`: remove the `language?: 'en' | 'uz'` field (interface
  and schema); phone validation for shop phone and owner mobile back to
  UK-only (`/^\+44\d{10}$/`).
- `src/models/Order.ts`: customer phone validation back to UK-only.
- `src/routes/shops.ts`: zod schemas — UK-only phone regexes, remove the
  `language` enum from create/update schemas.

**No DB migration.** A stale `language` field on existing shop documents is
ignored by Mongoose once removed from the schema; validation applies only to
new writes.

### Dashboard (React) — remove i18n system

- Delete `src/utils/i18n.ts` (1,135 lines, en+uz dictionaries),
  `src/hooks/useTranslation.ts`, `src/utils/locale.ts`.
- In the 15 components/pages calling `t('...')`, inline the English text
  taken verbatim from the existing `en` dictionary — no wording changes.
- `components/layout/Header.tsx`: remove the 🇬🇧/🇺🇿 language switcher; use
  the `enGB` date-fns locale unconditionally.
- `pages/Settings.tsx`: remove the voice-agent language selector.
- `src/types/index.ts`: remove `language?: 'en' | 'uz'` from the Shop type.
- Currency formatting: hardcode `£` where `locale.ts` helpers were used.

### Out of scope / untouched

- All Telnyx code and docs (`backend/docs/TELNYX_*.md`, webhook routes).
- Landing site (no Uzbek content; its middleware is CSP headers only).
- General README staleness, except lines that reference language
  configuration.

## Execution approach

Targeted removal, service by service (agent → backend → dashboard → env/docs),
verifying each service builds before moving on. One branch, one commit per
service.

Rejected alternatives:

- **Git-revert the Uzbek commits** (`c8a6f6b`, `3dfdc54`, `8a48cf5`): the i18n
  commit also introduced the English dictionary that 15 components now depend
  on, and discount/Telnyx work is interleaved — reverts would conflict heavily.
- **Big-bang single commit**: same edits, worse reviewability/bisectability.

## Verification

- Backend: `npm run build` (tsc must pass).
- Dashboard: `npm run build` (tsc + vite must pass).
- Agent: `python -m py_compile` on all `agent/*.py`.
- Residue sweep: `grep -ri "uzbek\|yandex\|+998\|'uz'"` across the repo
  (excluding node_modules, Telnyx docs, and this spec) returns nothing.
