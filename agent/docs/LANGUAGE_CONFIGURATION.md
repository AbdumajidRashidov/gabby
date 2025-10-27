# Multi-Language Support Configuration

The Pizza Order Voice Agent now supports multiple languages with automatic provider selection.

## Supported Languages

### 1. English (Default)
- **Language Code**: `en`, `en-US`, `en-GB`
- **STT Provider**: Deepgram (nova-2-phonecall)
- **TTS Provider**: Cartesia (British English voice)
- **Use Cases**: UK/US pizza shops

### 2. Uzbek
- **Language Code**: `uz`, `uz-UZ`
- **STT Provider**: Yandex SpeechKit
- **TTS Provider**: Yandex SpeechKit
- **Available Voices**:
  - `yulduz` (default) - Female voice
  - `zamira` - Female voice
  - `nigora` - Female voice
- **Use Cases**: Uzbekistan pizza shops

---

## Configuration

### Backend Setup (Required)

Add a `language` field to your shop's settings in the database:

```javascript
// MongoDB Shop Schema
{
  _id: ObjectId("..."),
  name: "My Pizza Shop",
  menu: [...],
  deliveryAreas: [...],
  settings: {
    language: "en",  // or "uz" for Uzbek
    minimumDeliveryOrder: 10.00,
    deliveryFee: 2.50,
    // ... other settings
  }
}
```

**Supported values**:
- `"en"` - English (uses Deepgram + Cartesia)
- `"en-GB"` - British English
- `"en-US"` - American English
- `"uz"` - Uzbek (uses Yandex SpeechKit)
- `"uz-UZ"` - Uzbek (full locale code)

### Environment Variables

#### For English (Default)
```bash
# Required for English
DEEPGRAM_API_KEY=your-deepgram-api-key
CARTESIA_API_KEY=your-cartesia-api-key
```

#### For Uzbek
```bash
# Required for Uzbek
YANDEX_API_KEY=your-yandex-api-key

# Optional: Customize Uzbek voice
YANDEX_VOICE_ID=yulduz  # Options: yulduz, zamira, nigora

# Alternative authentication (instead of API key)
# YANDEX_IAM_TOKEN=your-yandex-iam-token
# YANDEX_FOLDER_ID=your-yandex-folder-id
```

#### Get Yandex Cloud Credentials

1. Create a Yandex Cloud account: https://cloud.yandex.com
2. Create an API key:
   - Go to: https://console.cloud.yandex.com/iam
   - Click "Create API key"
   - Copy the API key (you won't be able to see it again!)
3. Add to `.env`:
   ```bash
   YANDEX_API_KEY=AQVN...your-key-here
   ```

---

## How It Works

### 1. Language Detection Flow

```
User calls shop
    ↓
Backend provides shop config with language setting
    ↓
Agent reads shop.settings.language
    ↓
Agent initializes appropriate STT/TTS providers
    ↓
Conversation happens in selected language
```

### 2. Provider Selection Logic

**In `agent_providers.py`**:

```python
def create_stt_provider(language: str):
    if language.startswith("uz"):
        return YandexSTT(...)  # For Uzbek
    else:
        return deepgram.STT(...)  # For English (default)

def create_tts_provider(language: str):
    if language.startswith("uz"):
        return YandexTTS(...)  # For Uzbek
    else:
        return cartesia.TTS(...)  # For English (default)
```

### 3. System Prompt Adaptation

The agent automatically adjusts its behavior based on language:

**English**:
```
CRITICAL LANGUAGE REQUIREMENT
⚠️ YOU MUST RESPOND EXCLUSIVELY IN ENGLISH
- Use British English exclusively
- This is MANDATORY - never switch to other languages
```

**Uzbek**:
```
CRITICAL LANGUAGE REQUIREMENT
⚠️ YOU MUST RESPOND EXCLUSIVELY IN UZBEK (O'ZBEK TILI)
- Use ONLY Uzbek language for ALL responses
- Use Latin script (not Cyrillic)
- This is MANDATORY - never switch to English
- Be natural and conversational in Uzbek
```

---

## Testing

### Test English Shop

1. Set shop language in database:
   ```javascript
   db.shops.updateOne(
     { _id: ObjectId("your-shop-id") },
     { $set: { "settings.language": "en" } }
   )
   ```

2. Run agent:
   ```bash
   python main.py console
   ```

3. Verify:
   - Logs show: `initializing_deepgram_stt`
   - Logs show: `initializing_cartesia_tts`
   - Agent speaks in English

### Test Uzbek Shop

1. Set shop language in database:
   ```javascript
   db.shops.updateOne(
     { _id: ObjectId("your-shop-id") },
     { $set: { "settings.language": "uz" } }
   )
   ```

2. Ensure Yandex credentials in `.env`:
   ```bash
   YANDEX_API_KEY=your-key-here
   ```

3. Run agent:
   ```bash
   python main.py console
   ```

4. Verify:
   - Logs show: `initializing_yandex_stt`
   - Logs show: `initializing_yandex_tts`
   - Agent speaks in Uzbek

---

## Troubleshooting

### Error: "Either YANDEX_API_KEY or YANDEX_IAM_TOKEN must be provided"

**Solution**: Add Yandex credentials to `.env`:
```bash
YANDEX_API_KEY=your-api-key-here
```

### Agent speaks English even though language is set to Uzbek

**Possible causes**:
1. Shop config not loading properly
2. Language field not set in database
3. Yandex credentials missing

**Check logs**:
```
shop_language_detected language=uz shop_name=...
initializing_yandex_stt language=uz
initializing_yandex_tts language=uz
```

### Yandex API returns 401 Unauthorized

**Solution**: Check your API key is valid and not expired. Create a new one if needed.

### LLM responds in wrong language

**Solution**: The system prompt has critical language instructions. Check that:
1. `get_system_prompt()` is receiving the correct language parameter
2. The LLM (Gemini) is receiving the full prompt with language instructions

---

## Adding New Languages

To add support for additional languages (e.g., Spanish, French):

1. **Choose STT/TTS providers** for the language
2. **Update `agent_providers.py`**:
   ```python
   def create_stt_provider(language: str):
       if language.startswith("uz"):
           return YandexSTT(...)
       elif language.startswith("es"):
           return SomeSpanishSTT(...)  # Add new provider
       else:
           return deepgram.STT(...)
   ```

3. **Update `prompts.py`** to include language-specific instructions
4. **Add credentials** to `config.py` and `.env.example`
5. **Test** thoroughly with native speakers

---

## API Reference

### Shop Settings Schema

```typescript
interface ShopSettings {
  language?: "en" | "en-GB" | "en-US" | "uz" | "uz-UZ";
  minimumDeliveryOrder?: number;
  deliveryFee?: number;
  estimatedDeliveryTime?: number;
  estimatedCollectionTime?: number;
}
```

### Agent Initialization

```python
from pizza_agent import PizzaOrderAgent

# Language is automatically extracted from shop_config
agent = PizzaOrderAgent(
    shop_config=shop_config,
    state_manager=state_manager,
    language="uz"  # Can be overridden manually
)
```

---

## Performance Notes

- **English (Deepgram + Cartesia)**: ~300-500ms latency
- **Uzbek (Yandex)**: ~500-800ms latency
- Both providers support real-time streaming for low-latency conversations

---

## Support

For issues or questions:
1. Check logs for provider initialization messages
2. Verify shop configuration in database
3. Test credentials with provider's API directly
4. Review this documentation

**Related Files**:
- `agent_providers.py` - Provider factory functions
- `config.py` - Environment configuration
- `prompts.py` - System prompt generation
- `pizza_agent.py` - Agent initialization
