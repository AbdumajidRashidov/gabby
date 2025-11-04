"""
Locale-specific configuration for different languages.

Provides currency symbols, phone formats, address formats, and other
locale-specific settings for the voice agent.
"""

from typing import Dict, Any
from dataclasses import dataclass


@dataclass
class LocaleConfig:
    """Configuration for a specific locale"""
    language_code: str
    language_name: str
    currency_symbol: str
    currency_name: str
    phone_format: str
    phone_regex: str
    phone_example: str
    address_format: str
    postcode_format: str
    country_name: str
    delivery_context: str  # How to refer to delivery in that language


# English (UK) Configuration
ENGLISH_UK_CONFIG = LocaleConfig(
    language_code="en",
    language_name="English",
    currency_symbol="£",
    currency_name="pounds",
    phone_format="+44XXXXXXXXXX",
    phone_regex=r"^\+44\d{10}$",
    phone_example="+447912345678",
    address_format="{line1}, {city}, {postcode}",
    postcode_format="SW1A 2AA",
    country_name="United Kingdom",
    delivery_context="UK postcode areas"
)

# Uzbek Configuration
UZBEK_CONFIG = LocaleConfig(
    language_code="uz",
    language_name="Uzbek",
    currency_symbol="so'm",
    currency_name="so'm",
    phone_format="+998XXXXXXXXX",
    phone_regex=r"^\+998\d{9}$",
    phone_example="+998901234567",
    address_format="{city}, {district}, {street}, {building}",
    postcode_format="100000",
    country_name="O'zbekiston",
    delivery_context="Toshkent shahri hududlari"  # Tashkent city areas
)

# Locale registry
LOCALE_REGISTRY: Dict[str, LocaleConfig] = {
    "en": ENGLISH_UK_CONFIG,
    "en-GB": ENGLISH_UK_CONFIG,
    "en-US": ENGLISH_UK_CONFIG,  # Can create US-specific config if needed
    "uz": UZBEK_CONFIG,
    "uz-UZ": UZBEK_CONFIG,
}


def get_locale_config(language: str) -> LocaleConfig:
    """
    Get locale configuration for a language.

    Args:
        language: Language code (e.g., "en", "uz", "en-GB")

    Returns:
        LocaleConfig for the language (defaults to English if not found)
    """
    # Normalize language code
    lang_normalized = language.lower() if language else "en"

    # Try exact match first
    if lang_normalized in LOCALE_REGISTRY:
        return LOCALE_REGISTRY[lang_normalized]

    # Try base language (e.g., "en" from "en-GB")
    base_lang = lang_normalized.split("-")[0]
    if base_lang in LOCALE_REGISTRY:
        return LOCALE_REGISTRY[base_lang]

    # Default to English
    return ENGLISH_UK_CONFIG


def format_currency(amount: float, language: str) -> str:
    """
    Format currency amount according to locale.

    Args:
        amount: Amount to format
        language: Language code

    Returns:
        Formatted currency string
    """
    locale = get_locale_config(language)

    if locale.language_code == "uz":
        # Uzbek: "50000 so'm" or "50 ming so'm"
        if amount >= 1000:
            # Format with thousands separator
            formatted = f"{int(amount):,}".replace(",", " ")
        else:
            formatted = f"{int(amount)}"
        return f"{formatted} {locale.currency_symbol}"
    else:
        # English: "£12.50"
        return f"{locale.currency_symbol}{amount:.2f}"


def format_phone(phone: str, language: str) -> str:
    """
    Format phone number according to locale.

    Args:
        phone: Phone number
        language: Language code

    Returns:
        Formatted phone string
    """
    locale = get_locale_config(language)

    # Remove all non-digit characters
    import re
    digits = re.sub(r'\D', '', phone)

    if locale.language_code == "uz":
        # Uzbek: +998 90 123 45 67
        if digits.startswith("998"):
            # +998 XX XXX XX XX
            return f"+998 {digits[3:5]} {digits[5:8]} {digits[8:10]} {digits[10:12]}"
        elif len(digits) == 9:
            # 90 123 45 67 -> +998 90 123 45 67
            return f"+998 {digits[0:2]} {digits[2:5]} {digits[5:7]} {digits[7:9]}"
    else:
        # English UK: +44 7912 345678
        if digits.startswith("44"):
            # +44 XXXX XXXXXX
            return f"+44 {digits[2:6]} {digits[6:]}"
        elif digits.startswith("0"):
            # 07912345678 -> +44 7912 345678
            return f"+44 {digits[1:5]} {digits[5:]}"

    return phone  # Return as-is if can't format


def get_delivery_areas_description(language: str) -> str:
    """
    Get delivery areas description for the locale.

    Args:
        language: Language code

    Returns:
        Description of delivery areas
    """
    locale = get_locale_config(language)

    if locale.language_code == "uz":
        return "Yetkazib berish hududlari"  # Delivery areas
    else:
        return "Delivery areas"


def get_time_format(minutes: int, language: str) -> str:
    """
    Format time duration according to locale.

    Args:
        minutes: Number of minutes
        language: Language code

    Returns:
        Formatted time string
    """
    locale = get_locale_config(language)

    if locale.language_code == "uz":
        return f"{minutes} daqiqa"  # minutes in Uzbek
    else:
        return f"{minutes} minutes"


def get_validation_patterns(language: str) -> Dict[str, Any]:
    """
    Get validation patterns for the locale.

    Args:
        language: Language code

    Returns:
        Dictionary with validation patterns
    """
    locale = get_locale_config(language)

    return {
        "phone_regex": locale.phone_regex,
        "phone_example": locale.phone_example,
        "phone_format": locale.phone_format,
        "postcode_format": locale.postcode_format,
    }


def get_locale_specific_prompt_data(language: str, shop_config: Dict[str, Any]) -> Dict[str, str]:
    """
    Get locale-specific data for system prompt.

    Args:
        language: Language code
        shop_config: Shop configuration

    Returns:
        Dictionary with locale-specific strings
    """
    locale = get_locale_config(language)
    settings = shop_config.get("settings", {})

    min_delivery = settings.get("minimumDeliveryOrder", 10.00)
    delivery_fee = settings.get("deliveryFee", 2.50)
    delivery_time = settings.get("estimatedDeliveryTime", 45)
    collection_time = settings.get("estimatedCollectionTime", 20)

    if locale.language_code == "uz":
        terminology_guide = f"""- Telefon raqam formati: {locale.phone_format}
- Misol: {locale.phone_example}
- Telefon raqam 12 raqamdan iborat (+998XXXXXXXXX)
- "pilyus", "plyus" yoki "plus" deganda + belgisini tushunish kerak
- Narxlar so'mda: "50 000 so'm"
- "olib ketish" yoki "yetkazib berish" deb so'rang
- Agar buyurtmachi "pilyus to'qqiz to'qqiz sakkiz..." desa, bu telefon raqam (+998...)
- Telefon raqam noto'g'ri bo'lsa, buyurtmachidan raqamlarni birin-birin aytishni so'rang"""
    else:
        terminology_guide = f"""- Say "collection" NOT "pickup"
- Say "postcode" NOT "zip code"
- Prices in pounds: "£12.50"
- Phone format: {locale.phone_format}
- Example: {locale.phone_example}
- UK mobile: 11 digits starting with 07
- UK landline: 10-11 digits starting with 01/02"""

    return {
        "currency_symbol": locale.currency_symbol,
        "min_delivery_formatted": format_currency(min_delivery, language),
        "delivery_fee_formatted": format_currency(delivery_fee, language),
        "delivery_time_formatted": get_time_format(delivery_time, language),
        "collection_time_formatted": get_time_format(collection_time, language),
        "phone_format": locale.phone_format,
        "phone_example": locale.phone_example,
        "country": locale.country_name,
        "delivery_context": locale.delivery_context,
        "terminology_guide": terminology_guide,
    }


# Example usage and testing
if __name__ == "__main__":
    # Test English
    print("=== English (UK) ===")
    en_locale = get_locale_config("en")
    print(f"Currency: {format_currency(12.50, 'en')}")
    print(f"Phone: {format_phone('+447912345678', 'en')}")
    print(f"Time: {get_time_format(45, 'en')}")

    # Test Uzbek
    print("\n=== Uzbek ===")
    uz_locale = get_locale_config("uz")
    print(f"Currency: {format_currency(50000, 'uz')}")
    print(f"Phone: {format_phone('+998901234567', 'uz')}")
    print(f"Time: {get_time_format(45, 'uz')}")
