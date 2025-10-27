# Locale-Specific Formatting

The voice agent automatically adjusts currencies, phone numbers, and other formats based on the shop's language setting.

---

## Supported Locales

### English (UK) - `en`

| Format | Example | Notes |
|--------|---------|-------|
| **Currency** | £12.50 | Pounds sterling with 2 decimal places |
| **Phone** | +44 7912 345678 | UK mobile (11 digits) or landline (10-11 digits) |
| **Phone Format** | +44XXXXXXXXXX | International format required |
| **Address** | Line 1, City, Postcode | UK address format |
| **Postcode** | SW1A 2AA | UK postcode format |
| **Time** | 45 minutes | Minutes in English |

**Example Conversation**:
```
Agent: "Your total is £19.50. Can I get your phone number?"
Customer: "07912345678"
Agent: "Great! And what's your postcode?"
Customer: "SW1A 2AA"
```

---

### Uzbek - `uz`

| Format | Example | Notes |
|--------|---------|-------|
| **Currency** | 50 000 so'm | So'm with space separators for thousands |
| **Phone** | +998 90 123 45 67 | Uzbek mobile (9 digits after country code) |
| **Phone Format** | +998XXXXXXXXX | International format required |
| **Address** | City, District, Street, Building | Uzbek address format |
| **Postcode** | 100000 | Uzbek postal code (6 digits) |
| **Time** | 45 daqiqa | Minutes in Uzbek |

**Example Conversation**:
```
Agent: "Sizning umumiy summa 50 000 so'm. Telefon raqamingizni aytib bera olasizmi?"
Customer: "901234567"
Agent: "Yaxshi! Manzilingiz qayerda?"
```

---

## Currency Formatting

### English (UK)
```python
£12.50   # Standard format
£0.99    # Less than £1
£150.00  # Over £100
```

### Uzbek
```python
12 500 so'm    # Space separator for thousands
50 000 so'm    # Larger amounts
150 000 so'm   # Uses space, not comma
```

**Price Examples**:

| Amount | English | Uzbek |
|--------|---------|-------|
| 12.50 | £12.50 | 12 500 so'm |
| 50.00 | £50.00 | 50 000 so'm |
| 125.99 | £125.99 | 125 990 so'm |

---

## Phone Number Formatting

### English (UK)

**Input Formats Accepted**:
- `07912345678` (UK mobile without country code)
- `+447912345678` (International format)
- `+44 7912 345678` (With spaces)

**Normalized Output**: `+44 7912 345678`

**Validation**:
- UK Mobile: 11 digits starting with `07`
- UK Landline: 10-11 digits
- International format: `+44` followed by 10 digits

### Uzbek

**Input Formats Accepted**:
- `901234567` (Uzbek mobile without country code)
- `+998901234567` (International format)
- `+998 90 123 45 67` (With spaces)

**Normalized Output**: `+998 90 123 45 67`

**Validation**:
- Uzbek Mobile: 9 digits after `+998`
- Common prefixes: 90, 91, 93, 94, 95, 97, 98, 99

---

## Address Formatting

### English (UK)
```
Format: {line1}, {city}, {postcode}

Example:
10 Downing Street, London, SW1A 2AA
```

### Uzbek
```
Format: {city}, {district}, {street}, {building}

Example (in Uzbek):
Toshkent, Yunusobod tumani, Amir Temur ko'chasi, 5-uy
```

---

## Time Formatting

### English
```
45 minutes
1 hour
30 minutes
```

### Uzbek
```
45 daqiqa
1 soat
30 daqiqa
```

---

## System Prompt Adjustments

The system prompt automatically includes locale-specific information:

### English Version:
```
## DELIVERY INFORMATION
- We deliver to UK postcode areas: SW1A, SW1B, SW2
- Minimum delivery order: £10.00
- Delivery fee: £2.50
- Estimated delivery time: 45 minutes
- Estimated collection time: 20 minutes

## CUSTOMER DETAILS
- Phone: UK mobile (Format: +44XXXXXXXXXX, Example: +447912345678)
```

### Uzbek Version:
```
## DELIVERY INFORMATION
- We deliver to Toshkent shahri hududlari: Yunusobod, Mirzo Ulug'bek
- Minimum delivery order: 50 000 so'm
- Delivery fee: 10 000 so'm
- Estimated delivery time: 45 daqiqa
- Estimated collection time: 20 daqiqa

## CUSTOMER DETAILS
- Phone: O'zbekiston mobile (Format: +998XXXXXXXXX, Example: +998901234567)
```

---

## Menu Formatting

Menu prices automatically adjust based on locale:

### English Menu:
```
- Margherita Pizza
  Small: £8.99
  Medium: £11.99
  Large: £14.99
- Coca Cola: £1.99
```

### Uzbek Menu:
```
- Margarita Pitsa
  Kichik: 35 000 so'm
  O'rtacha: 50 000 so'm
  Katta: 65 000 so'm
- Coca Cola: 8 000 so'm
```

---

## Implementation

### In Agent Code

The `locale_config.py` module provides:

```python
from locale_config import format_currency, format_phone, get_locale_config

# Get locale for language
locale = get_locale_config("uz")

# Format currency
price = format_currency(50000, "uz")  # "50 000 so'm"

# Format phone
phone = format_phone("+998901234567", "uz")  # "+998 90 123 45 67"
```

### In Backend

Phone validation accepts both UK and Uzbek formats:

```typescript
phone: {
  validate: {
    validator: function(v: string) {
      // UK: +44XXXXXXXXXX or Uzbek: +998XXXXXXXXX
      return /^\+44\d{10}$/.test(v) || /^\+998\d{9}$/.test(v);
    }
  }
}
```

---

## Testing Locale Formats

### Test English Shop

```bash
# Set language to English
curl -X PATCH http://localhost:5050/api/shops/SHOP_ID \
  -d '{"settings": {"language": "en"}}'

# Run agent
python main.py console

# Expected output:
# - Prices in £
# - Phone format: +44
# - Time in "minutes"
```

### Test Uzbek Shop

```bash
# Set language to Uzbek
curl -X PATCH http://localhost:5050/api/shops/SHOP_ID \
  -d '{"settings": {"language": "uz"}}'

# Run agent
python main.py console

# Expected output:
# - Prices in "so'm"
# - Phone format: +998
# - Time in "daqiqa"
```

---

## Currency Conversion

**Note**: The system does NOT automatically convert prices. You must set prices in your shop's currency:

- **UK Shops**: Set menu prices in GBP (pounds)
- **Uzbek Shops**: Set menu prices in UZS (so'm)

The locale system only changes how prices are **displayed and spoken**, not the actual values.

---

## Adding New Locales

To add support for a new locale (e.g., Spanish, Turkish):

1. **Add locale config** in `locale_config.py`:
   ```python
   SPANISH_CONFIG = LocaleConfig(
       language_code="es",
       currency_symbol="€",
       phone_format="+34XXXXXXXXX",
       # ... other settings
   )
   ```

2. **Update backend validation** in `Shop.ts`:
   ```typescript
   // Add Spanish phone validation
   /^\+34\d{9}$/.test(v)
   ```

3. **Update agent providers** in `agent_providers.py`:
   ```python
   elif lang_code == "es":
       return SpanishSTT(...)
   ```

---

## Best Practices

1. **Always use international phone format** with country code (+44, +998)
2. **Set correct language** in shop settings before testing
3. **Use locale-specific test data** when testing different languages
4. **Verify currency displays correctly** in system prompts
5. **Test phone number validation** with both valid and invalid formats

---

## Troubleshooting

### Issue: Prices showing wrong currency symbol

**Check**: Shop language setting in database
```javascript
db.shops.findOne({_id: ObjectId("...")}, {settings: 1})
```

### Issue: Phone validation failing

**Check**: Phone number format matches locale
- UK: Must start with `+44`
- Uzbek: Must start with `+998`

### Issue: Agent speaking prices incorrectly

**Check**: System prompt includes locale-specific formatting
- Look for `locale_data` in logs
- Verify `format_currency()` is being called with correct language

---

## Reference

**Files**:
- `agent/locale_config.py` - Locale configuration and formatting
- `agent/prompts.py` - Uses locale formats in system prompt
- `backend/src/models/Shop.ts` - Phone validation for both locales
- `agent/docs/LANGUAGE_CONFIGURATION.md` - Language setup guide

**Related**:
- See `LANGUAGE_CONFIGURATION.md` for overall language setup
- See shop `settings.language` field in database schema
