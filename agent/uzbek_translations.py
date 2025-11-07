"""
Uzbek translations and transliterations for menu items.

This module provides phonetic Uzbek equivalents for English menu items
to improve Yandex TTS pronunciation quality.
"""

from typing import Dict, Optional


# Menu item translations (English -> Uzbek)
MENU_TRANSLATIONS = {
    # Pizzas
    "pizza": "pitsa",
    "margherita": "margarita",
    "pepperoni": "pepperoniy",
    "steak":"steyk",
    "hawaiian": "gavayi",
    "vegetarian": "vegetarian",
    "veggie": "sabzavotli",
    "bbq chicken": "barbekyu tovuq",
    "bbq": "barbekyu",
    "meat feast": "go'shtli",
    "meat lovers": "go'shtli",
    "four cheese": "to'rt pishloqli",
    "cheese": "pishloqli",
    "supreme": "maxsus",
    "deluxe": "maxsus",
    "seafood": "dengiz mahsulotlari",
    "spicy": "achchiq",
    "hot": "achchiq",
    "mexican": "meksikancha",
    "italian": "italyancha",

    # Drinks
    "coke": "kola",
    "coca-cola": "koka-kola",
    "pepsi": "pepsi",
    "sprite": "sprayt",
    "fanta": "fanta",
    "water": "suv",
    "juice": "sharbat",
    "apple juice": "olma sharbati",
    "orange juice": "apelsin sharbati",
    "lemonade": "limonad",
    "iced tea": "sovuq choy",
    "milk": "sut",

    # Sides
    "fries": "kartoshka friy",
    "french fries": "kartoshka friy",
    "garlic bread": "sarimsoqli non",
    "chicken wings": "tovuq qanotchalari",
    "wings": "qanotchalar",
    "salad": "salat",
    "coleslaw": "karam salati",
    "onion rings": "piyoz halqalari",
    "mozzarella sticks": "modsarella tayoqchalari",
    "potato wedges": "kartoshka bo'laklari",

    # Sizes
    "small": "kichik",
    "medium": "o'rta",
    "large": "katta",
    "extra large": "juda katta",

    # Toppings/Ingredients (in case they're mentioned)
    "cheese": "pishloq",
    "tomato": "pomidor",
    "mushroom": "qo'ziqorin",
    "onion": "piyoz",
    "pepper": "qalampir",
    "olive": "zaytun",
    "ham": "jambon",
    "bacon": "bekon",
    "sausage": "kolbasa",
    "chicken": "tovuq",
    "beef": "mol go'shti",
    "pineapple": "ananas",
}


def translate_item_name(english_name: str) -> str:
    """
    Translate an English menu item name to Uzbek.

    Args:
        english_name: The English name of the item

    Returns:
        Uzbek translation/transliteration, or original if not found
    """
    # Convert to lowercase for matching
    name_lower = english_name.lower().strip()

    # Direct match
    if name_lower in MENU_TRANSLATIONS:
        return MENU_TRANSLATIONS[name_lower]

    # Try to match parts (e.g., "Large Pepperoni Pizza" -> "Katta Pepperoni Pitsa")
    words = name_lower.split()
    translated_words = []

    for word in words:
        if word in MENU_TRANSLATIONS:
            translated_words.append(MENU_TRANSLATIONS[word])
        else:
            # Keep original if no translation (capitalize first letter)
            translated_words.append(word.capitalize())

    return " ".join(translated_words)


def translate_menu_items(items: list, language: str = "en") -> list:
    """
    Translate menu item names in a list of items if language is Uzbek.

    Args:
        items: List of order items (each with 'name' field)
        language: Language code

    Returns:
        Items with translated names if language is Uzbek, otherwise original
    """
    if not language.lower().startswith("uz"):
        return items

    translated_items = []
    for item in items:
        translated_item = item.copy()
        if "name" in translated_item:
            translated_item["name"] = translate_item_name(translated_item["name"])
        translated_items.append(translated_item)

    return translated_items


def translate_text_with_items(text: str, language: str = "en") -> str:
    """
    Translate menu item names within a text string for better TTS.

    Useful for agent responses that mention menu items.

    Args:
        text: Text containing English menu item names
        language: Language code

    Returns:
        Text with translated item names if language is Uzbek
    """
    if not language.lower().startswith("uz"):
        return text

    result = text

    # Sort by length (longest first) to avoid partial replacements
    sorted_translations = sorted(
        MENU_TRANSLATIONS.items(),
        key=lambda x: len(x[0]),
        reverse=True
    )

    for english, uzbek in sorted_translations:
        # Case-insensitive replacement while preserving case pattern
        import re

        # Match whole words only
        pattern = r'\b' + re.escape(english) + r'\b'

        # Replace with case matching
        def replace_with_case(match):
            original = match.group()
            if original.isupper():
                return uzbek.upper()
            elif original[0].isupper():
                return uzbek.capitalize()
            else:
                return uzbek

        result = re.sub(pattern, replace_with_case, result, flags=re.IGNORECASE)

    return result


# Example usage
if __name__ == "__main__":
    print("=== Testing Uzbek Translations ===\n")

    # Test individual items
    test_items = [
        "Pepperoni Pizza",
        "Large Margherita",
        "Coca-Cola",
        "French Fries",
        "Apple Juice",
        "Chicken Wings"
    ]

    print("Individual translations:")
    for item in test_items:
        print(f"  {item} -> {translate_item_name(item)}")

    print("\n--- Test order items ---")
    order_items = [
        {"name": "Pepperoni Pizza", "size": "large", "quantity": 1},
        {"name": "Coca-Cola", "quantity": 2},
        {"name": "French Fries", "quantity": 1}
    ]

    translated = translate_menu_items(order_items, "uz")
    for item in translated:
        print(f"  {item}")

    print("\n--- Test text translation ---")
    text = "You ordered one Large Pepperoni Pizza, French Fries, and a Coca-Cola."
    translated_text = translate_text_with_items(text, "uz")
    print(f"Original: {text}")
    print(f"Translated: {translated_text}")
