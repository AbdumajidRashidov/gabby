import aiohttp
import structlog
from typing import Dict, Any
from state_manager import OrderStateManager
from config import config

logger = structlog.get_logger()


# Language-specific message helpers
def _get_message(key: str, language: str = "en", **kwargs) -> str:
    """Get language-specific message"""
    messages = {
        "en": {
            "postcode_error": "Sorry, I'm having trouble processing your postcode right now. Would you like to collect instead?",
            "postcode_validation_error": "Sorry, I couldn't check that postcode right now. Would you like to collect instead?",
            "size_required": "What size {item_name} would you like? We have {sizes}.",
            "item_available": "Great! {size} {item_name} is £{price:.2f}.",
            "item_available_no_size": "Great! {item_name} is £{price:.2f}.",
            "size_not_available": "Sorry, we don't have {size} {item_name}. We have {sizes}.",
            "item_not_found": "Sorry, I couldn't find {item_name} on our menu. Would you like me to tell you what we have?",
            "item_check_error": "Sorry, I'm having trouble checking that item. Could you try again?",
            "price_lookup_error": "I need to check the prices first. Let me look up each item for you.",
            "price_not_found_error": "I need to verify the price for {item_name}. Let me check that for you.",
            "total_error": "I'm having trouble calculating the total. Let me check those items again.",
            "order_empty": "Your order is empty. What would you like to order?",
            "name_required": "I need your name to complete the order. What's your name?",
            "phone_required": "I need your phone number to complete the order. What's your phone number?",
            "phone_validation_uk": "I have {count} digits for your phone number, but UK numbers should be 10 or 11 digits. Could you please repeat your phone number?",
            "phone_validation_uz": "Telefon raqamingiz {count} raqamdan iborat, lekin O'zbekiston raqami +998 bilan boshlanib, jami 12 raqamdan iborat bo'lishi kerak. Masalan: +998 90 123 45 67. Iltimos, telefon raqamingizni qayta aytib bering.",
            "postcode_required": "I need your postcode for delivery. What's your postcode?",
            "phone_format_error": "There seems to be an issue with the phone number format. The number I have is {phone}. Could you please confirm your phone number again?",
            "order_submit_error": "Sorry, there was a problem placing your order. Let me transfer you to someone who can help.",
            "order_submit_generic_error": "Sorry, I couldn't complete your order. Let me get someone to help you.",
            "order_success": "Order #{order_number} confirmed!",
            "modify_system_error": "Sorry, I'm having trouble accessing the system right now. Let me transfer you to someone who can help.",
            "modify_search_error": "I'm having trouble finding your order. Let me transfer you to someone who can help.",
            "modify_no_orders": "I couldn't find any recent orders for this phone number. Could you check the number is correct?",
            "modify_no_modifiable": "I found your previous orders, but they can't be modified anymore. Is there anything else I can help you with?",
            "modify_order_not_found": "I couldn't find order #{order_number}. Your modifiable orders are: {orders}.",
            "modify_current_order": "I found order #{order_number} with {items}. What would you like to add or remove?",
            "modify_too_late": "Order #{order_number} is already {status}, so I can't change the items anymore. I can update special instructions or you can cancel and place a new order. What would you prefer?",
            "modify_price_error": "I couldn't find the price for {item_name}. Let me transfer you to someone who can help.",
            "modify_no_changes": "I didn't receive any changes to make. What would you like to modify?",
            "modify_success": "I've updated order #{order_number}. {changes}. Your new total is {total}. You'll receive a confirmation text shortly.",
            "modify_time_error": "Order #{order_number} has passed the modification window. Let me transfer you to the shop who can help.",
            "modify_preparing_error": "Order #{order_number} is already being prepared, so I can't change the items. I can update special instructions or you can cancel and reorder. What would you like?",
            "modify_generic_error": "I couldn't modify this order. Let me transfer you to someone who can help.",
            "modify_exception": "Sorry, I'm having trouble modifying your order. Let me transfer you to someone who can help.",
            "cancel_system_error": "Sorry, I'm having trouble accessing the system right now. Let me transfer you to someone who can help.",
            "cancel_search_error": "I'm having trouble finding your order. Let me transfer you to someone who can help.",
            "cancel_no_orders": "I couldn't find any recent orders for this phone number. Could you check the number is correct, or would you like me to transfer you to someone who can help?",
            "cancel_already_preparing": "I found your order(s) {orders}, but they're already being prepared or on the way. I can transfer you to the shop manager who can help you with this. Would you like me to do that?",
            "cancel_already_complete": "I found your previous orders, but they've already been completed or cancelled. Is there anything else I can help you with?",
            "cancel_order_not_found": "I couldn't find order #{order_number} in your cancellable orders. Your cancellable orders are: {orders}. Which one would you like to cancel?",
            "cancel_multiple_orders": "I found {count} cancellable orders for this number: {orders}. Which order number would you like to cancel?",
            "cancel_not_cancellable": "I'm sorry, but order #{order_number} is already {status}. I can transfer you to the shop manager who can help you with this. Would you like me to do that?",
            "cancel_success": "I've cancelled order #{order_number} for £{total:.2f}. You should receive a confirmation text shortly. Is there anything else I can help you with?",
            "cancel_out_for_delivery": "I'm sorry, but order #{order_number} is already out for delivery. I can transfer you to a manager who may be able to contact the driver. Would you like me to do that?",
            "cancel_time_error": "I'm sorry, but order #{order_number} has passed the cancellation window. Let me transfer you to the shop manager who can help you with this.",
            "cancel_already_delivered": "Order #{order_number} has already been delivered, so I can't cancel it. Is there something wrong with your order? Let me transfer you to someone who can help.",
            "cancel_generic_error": "I'm unable to cancel this order automatically. Let me transfer you to someone who can help. The system said: {error}",
            "cancel_exception": "Sorry, I'm having trouble cancelling your order. Let me transfer you to someone who can help right away.",
            "transfer_message": "Let me transfer you to one of our team members who can help you with that.",
            "transfer_error": "I'm having trouble transferring you. Please hold.",
        },
        "uz": {
            "postcode_error": "Kechirasiz, manzilingizni tekshirishda muammo bor. O'zingiz olib ketsangiz bo'ladimi?",
            "postcode_validation_error": "Kechirasiz, hozir manzilni tekshira olmayapman. O'zingiz olib ketsangiz bo'ladimi?",
            "size_required": "{item_name}ning qanday o'lchamini xohlaysiz? Bizda {sizes} bor.",
            "item_available": "Ajoyib! {size} {item_name} {price} so'm.",
            "item_available_no_size": "Ajoyib! {item_name} {price} so'm.",
            "size_not_available": "Kechirasiz, bizda {size} {item_name} yo'q. Bizda {sizes} bor.",
            "item_not_found": "Kechirasiz, {item_name}ni menyumizda topa olmadim. Bizda nimalar borligini aytib beraymi?",
            "item_check_error": "Kechirasiz, mahsulotni tekshirishda muammo bo'ldi. Qayta aytib ko'ring?",
            "price_lookup_error": "Avval narxlarni tekshirishim kerak. Har bir mahsulotni tekshirib ko'raman.",
            "price_not_found_error": "{item_name}ning narxini tekshirishim kerak. Tekshirib ko'raman.",
            "total_error": "Umumiy narxni hisoblashda muammo bo'ldi. Mahsulotlarni yana bir bor tekshirib ko'raman.",
            "order_empty": "Buyurtmangiz bo'sh. Nima buyurtma qilmoqchisiz?",
            "name_required": "Buyurtmani yakunlash uchun ismingiz kerak. Ismingiz nima?",
            "phone_required": "Buyurtmani yakunlash uchun telefon raqamingiz kerak. Telefon raqamingiz nima?",
            "phone_validation_uk": "Telefon raqamingiz {count} raqamdan iborat, lekin Britaniya raqamlari 10 yoki 11 raqamdan iborat bo'lishi kerak. Iltimos, telefon raqamingizni qayta aytib bering.",
            "phone_validation_uz": "Telefon raqamingiz {count} raqamdan iborat, lekin O'zbekiston raqami +998 bilan boshlanib, jami 12 raqamdan iborat bo'lishi kerak. Masalan: +998 90 123 45 67. Iltimos, telefon raqamingizni qayta aytib bering.",
            "postcode_required": "Yetkazib berish uchun manzilingiz kerak. Manzilingiz qayerda?",
            "phone_format_error": "Telefon raqam formatida muammo bor. Menda {phone} raqami bor. Iltimos, telefon raqamingizni yana bir bor tasdiqlang?",
            "order_submit_error": "Kechirasiz, buyurtmani joylashtirishda muammo bo'ldi. Sizni yordam bera oladigan xodimga bog'layman.",
            "order_submit_generic_error": "Kechirasiz, buyurtmangizni yakunlay olmadim. Sizga yordam beradigan odamni topaman.",
            "order_success": "#{order_number} buyurtma tasdiqlandi!",
            "modify_system_error": "Kechirasiz, tizimga kirishda muammo bor. Sizni yordam bera oladigan xodimga bog'layman.",
            "modify_search_error": "Buyurtmangizni topishda muammo bo'lyapti. Sizni yordam bera oladigan xodimga bog'layman.",
            "modify_no_orders": "Bu telefon raqamiga oxirgi buyurtmalarni topa olmadim. Raqamni tekshirib ko'ring?",
            "modify_no_modifiable": "Avvalgi buyurtmalaringizni topdim, lekin ularni o'zgartirib bo'lmaydi. Yana qanday yordam bera olaman?",
            "modify_order_not_found": "#{order_number} buyurtmani topa olmadim. O'zgartirish mumkin bo'lgan buyurtmalar: {orders}.",
            "modify_current_order": "#{order_number} buyurtmangizni topdim, unda {items} bor. Nima qo'shmoqchisiz yoki olib tashlamoqchisiz?",
            "modify_too_late": "#{order_number} buyurtma allaqachon {status}, shuning uchun mahsulotlarni o'zgartira olmayman. Ko'rsatmalarni yangilashim yoki bekor qilib qaytadan buyurtma berishingiz mumkin. Nima qilishni xohlaysiz?",
            "modify_price_error": "{item_name}ning narxini topa olmadim. Sizni yordam bera oladigan xodimga bog'layman.",
            "modify_no_changes": "O'zgarishlar qabul qilmadim. Nimani o'zgartirmoqchisiz?",
            "modify_success": "#{order_number} buyurtmani yangiladim. {changes}. Yangi summa {total}. Tez orada SMS tasdig olasiz.",
            "modify_time_error": "#{order_number} buyurtma o'zgartirish muddatidan o'tib ketgan. Sizni yordam bera oladigan do'konga bog'layman.",
            "modify_preparing_error": "#{order_number} buyurtma allaqachon tayyorlanmoqda, shuning uchun mahsulotlarni o'zgartira olmayman. Ko'rsatmalarni yangilashim yoki bekor qilib qaytadan buyurtma berishingiz mumkin. Nima qilishni xohlaysiz?",
            "modify_generic_error": "Bu buyurtmani o'zgartira olmadim. Sizni yordam bera oladigan xodimga bog'layman.",
            "modify_exception": "Kechirasiz, buyurtmangizni o'zgartirishda muammo bo'ldi. Sizni yordam bera oladigan xodimga bog'layman.",
            "cancel_system_error": "Kechirasiz, tizimga kirishda muammo bor. Sizni yordam bera oladigan xodimga bog'layman.",
            "cancel_search_error": "Buyurtmangizni topishda muammo bo'lyapti. Sizni yordam bera oladigan xodimga bog'layman.",
            "cancel_no_orders": "Bu telefon raqamiga oxirgi buyurtmalarni topa olmadim. Raqamni tekshirib ko'ring yoki sizni yordam bera oladigan xodimga bog'layinmi?",
            "cancel_already_preparing": "{orders} buyurtmangiz(lar)ni topdim, lekin ular allaqachon tayyorlanmoqda yoki yo'lda. Sizni bu borada yordam bera oladigan do'kon menejeriga bog'layman. Rozimisiz?",
            "cancel_already_complete": "Avvalgi buyurtmalaringizni topdim, lekin ular allaqachon yakunlangan yoki bekor qilingan. Yana qanday yordam bera olaman?",
            "cancel_order_not_found": "#{order_number} buyurtmani bekor qilish mumkin bo'lgan buyurtmalaringizda topa olmadim. Bekor qilish mumkin bo'lgan buyurtmalar: {orders}. Qaysi birini bekor qilmoqchisiz?",
            "cancel_multiple_orders": "Bu raqamga {count} ta bekor qilish mumkin bo'lgan buyurtma topdim: {orders}. Qaysi buyurtma raqamini bekor qilmoqchisiz?",
            "cancel_not_cancellable": "Kechirasiz, lekin #{order_number} buyurtma allaqachon {status}. Sizni bu borada yordam bera oladigan do'kon menejeriga bog'layman. Rozimisiz?",
            "cancel_success": "#{order_number} buyurtmani {total} so'm uchun bekor qildim. Tez orada SMS tasdig olasiz. Yana qanday yordam bera olaman?",
            "cancel_out_for_delivery": "Kechirasiz, lekin #{order_number} buyurtma allaqachon yo'lda. Sizni haydovchiga aloqa qila oladigan menejerga bog'layman. Rozimisiz?",
            "cancel_time_error": "Kechirasiz, lekin #{order_number} buyurtma bekor qilish muddatidan o'tib ketgan. Sizni bu borada yordam bera oladigan do'kon menejeriga bog'layman.",
            "cancel_already_delivered": "#{order_number} buyurtma allaqachon yetkazib berilgan, shuning uchun uni bekor qila olmayman. Buyurtmangizda muammo bormi? Sizni yordam bera oladigan xodimga bog'layman.",
            "cancel_generic_error": "Bu buyurtmani avtomatik bekor qila olmayman. Sizni yordam bera oladigan xodimga bog'layman. Tizim xabari: {error}",
            "cancel_exception": "Kechirasiz, buyurtmangizni bekor qilishda muammo bo'ldi. Darhol sizni yordam bera oladigan xodimga bog'layman.",
            "transfer_message": "Sizni bu borada yordam bera oladigan xodimimizga bog'layman.",
            "transfer_error": "Sizni bog'lashda muammo bo'lyapti. Iltimos, kuting.",
        }
    }

    lang = "uz" if language.lower().startswith("uz") else "en"
    template = messages[lang].get(key, messages["en"].get(key, key))

    try:
        return template.format(**kwargs)
    except KeyError:
        return template


async def validate_postcode_impl(
    args: Dict[str, Any],
    shop_config: Dict[str, Any],
    state_manager: OrderStateManager,
    session: aiohttp.ClientSession,
    language: str = "en"
) -> Dict[str, Any]:
    """Validate UK postcode for delivery"""
    try:
        postcode = args.get("postcode", "").strip()

        # Extract shop_id - handle both ObjectId and string formats
        shop_id = shop_config.get("_id") or shop_config.get("id")
        if isinstance(shop_id, dict):
            # If it's an ObjectId object like {"$oid": "..."}, extract the string
            shop_id = shop_id.get("$oid") or str(shop_id)
        elif shop_id:
            shop_id = str(shop_id)

        logger.info("validating_postcode", postcode=postcode, shop_id=shop_id)

        # Validate we have a shop_id
        if not shop_id:
            logger.error("no_shop_id_found", shop_config=shop_config)
            return {
                "valid": False,
                "message": _get_message("postcode_error", language)
            }

        # Call backend API
        async with session.post(
            f"{config.backend_url}/api/postcode/validate",
            json={"postcode": postcode, "shopId": shop_id}
        ) as response:
            result = await response.json()

            if result.get("valid"):
                # Update state with validated postcode
                try:
                    state_manager.set_delivery_postcode(result.get("postcode"))
                    state_manager.update_state({
                        "delivery_fee": result.get("deliveryFee", 2.50)
                    })
                except Exception as state_error:
                    logger.warning("failed_to_update_state", error=str(state_error))
                    # Continue anyway - the validation was successful

            logger.info("postcode_validated", result=result)
            return result

    except Exception as e:
        logger.error("postcode_validation_error", error=str(e))
        return {
            "valid": False,
            "message": _get_message("postcode_validation_error", language)
        }


async def check_item_availability_impl(
    args: Dict[str, Any],
    shop_config: Dict[str, Any],
    _state_manager: OrderStateManager,
    _session: aiohttp.ClientSession,
    language: str = "en"
) -> Dict[str, Any]:
    """Check if menu item exists and get price"""
    try:
        item_name = args.get("item_name", "").lower().strip()
        size = args.get("size", "").lower().strip() if args.get("size") else None

        logger.info("checking_item", item_name=item_name, size=size)

        menu = shop_config.get("menu", [])
        from locale_config import format_currency
        from uzbek_translations import translate_item_name, translate_text_with_items

        # Search menu
        for item in menu:
            if item_name in item.get("name", "").lower():
                # Check if size is required
                sizes = item.get("sizes", {})

                # Get translated item name for Uzbek TTS
                display_name = translate_item_name(item['name']) if language.lower().startswith("uz") else item['name']

                if sizes:
                    if not size:
                        # Translate size names too
                        translated_sizes = [translate_item_name(s) if language.lower().startswith("uz") else s for s in sizes.keys()]
                        sizes_str = ', '.join(translated_sizes)
                        return {
                            "available": True,
                            "item": item,
                            "requires_size": True,
                            "available_sizes": list(sizes.keys()),
                            "message": _get_message("size_required", language, item_name=display_name, sizes=sizes_str)
                        }

                    # Check if requested size exists
                    if size in sizes or size.capitalize() in sizes:
                        size_key = size if size in sizes else size.capitalize()
                        price_formatted = format_currency(sizes[size_key], language)
                        # Translate size for display
                        display_size = translate_item_name(size_key) if language.lower().startswith("uz") else size_key
                        return {
                            "available": True,
                            "item": item,
                            "size": size_key,
                            "price": sizes[size_key],
                            "message": _get_message("item_available", language, size=display_size, item_name=display_name, price=sizes[size_key]) if language.startswith("en") else f"Ajoyib! {display_size} {display_name} {price_formatted}."
                        }
                    else:
                        # Translate size names for error message
                        translated_sizes = [translate_item_name(s) if language.lower().startswith("uz") else s for s in sizes.keys()]
                        sizes_str = ', '.join(translated_sizes)
                        display_size = translate_item_name(size) if language.lower().startswith("uz") else size
                        return {
                            "available": False,
                            "message": _get_message("size_not_available", language, size=display_size, item_name=display_name, sizes=sizes_str)
                        }
                else:
                    # No size variants
                    price = item.get("price", 0)
                    price_formatted = format_currency(price, language)
                    return {
                        "available": True,
                        "item": item,
                        "price": price,
                        "message": _get_message("item_available_no_size", language, item_name=display_name, price=price) if language.startswith("en") else f"Ajoyib! {display_name} {price_formatted}."
                    }

        # Item not found - translate the searched item name
        logger.warning("item_not_found", item_name=item_name)
        display_item_name = translate_item_name(item_name) if language.lower().startswith("uz") else item_name
        return {
            "available": False,
            "message": _get_message("item_not_found", language, item_name=display_item_name)
        }

    except Exception as e:
        logger.error("item_check_error", error=str(e))
        return {
            "available": False,
            "message": _get_message("item_check_error", language)
        }


async def calculate_total_impl(
    args: Dict[str, Any],
    shop_config: Dict[str, Any],
    state_manager: OrderStateManager,
    session: aiohttp.ClientSession,
    language: str = "en"
) -> Dict[str, Any]:
    """Calculate order total with deals and fees"""
    try:
        items = args.get("items", [])

        # Handle if items are strings (from LLM) - convert to simple fallback
        if items and isinstance(items[0], str):
            logger.warning("items_are_strings", items=items)
            # Return a simple message - the LLM should call check_item_availability first
            return {
                "error": True,
                "message": _get_message("price_lookup_error", language),
                "subtotal": 0,
                "total": 0
            }

        # Extract shop_id - handle both ObjectId and string formats
        shop_id = shop_config.get("_id") or shop_config.get("id")
        if isinstance(shop_id, dict):
            shop_id = shop_id.get("$oid") or str(shop_id)
        elif shop_id:
            shop_id = str(shop_id)

        state = state_manager.get_state()
        order_type = state.get("order_type", "collection")

        logger.info("calculating_total", items_count=len(items), order_type=order_type)

        # Auto-lookup missing prices from menu
        menu = shop_config.get("menu", [])
        processed_items = []

        for item in items:
            # If item is missing 'name' or 'price', try to enrich it
            item_name = item.get("name") or item.get("item_name", "")
            size = item.get("size", "").lower().strip() if item.get("size") else None
            quantity = item.get("quantity", 1)
            price = item.get("price")

            # If price is missing, look it up from menu
            if price is None and item_name:
                logger.info("looking_up_price", item_name=item_name, size=size)

                for menu_item in menu:
                    if item_name.lower() in menu_item.get("name", "").lower():
                        sizes = menu_item.get("sizes", {})

                        if sizes and size:
                            # Find the size (case-insensitive)
                            for size_key, size_price in sizes.items():
                                if size.lower() == size_key.lower():
                                    price = size_price
                                    item_name = menu_item["name"]  # Use canonical name
                                    break
                        elif not sizes:
                            # No size variants
                            price = menu_item.get("price", 0)
                            item_name = menu_item["name"]

                        if price is not None:
                            break

                if price is None:
                    logger.warning("price_not_found", item_name=item_name, size=size)
                    # Return error asking LLM to check availability first
                    return {
                        "error": True,
                        "message": _get_message("price_not_found_error", language, item_name=item_name),
                        "subtotal": 0,
                        "total": 0
                    }

            # Build item dict, only include size if it has a value
            processed_item = {
                "name": item_name,
                "quantity": quantity,
                "price": price
            }

            # Only add size if it exists
            if size:
                processed_item["size"] = size.capitalize()

            processed_items.append(processed_item)

        # Call backend API with processed items
        async with session.post(
            f"{config.backend_url}/api/orders/calculate",
            json={
                "items": processed_items,
                "shopId": shop_id,
                "orderType": order_type
            }
        ) as response:
            result = await response.json()

            # Update state with calculated total
            state_manager.update_state({
                "total": result.get("total", 0),
                "delivery_fee": result.get("deliveryFee", 0)
            })

            logger.info("total_calculated", result=result)
            return result

    except Exception as e:
        logger.error("total_calculation_error", error=str(e))
        # Try to calculate from processed_items if available
        try:
            items_to_use = processed_items if 'processed_items' in locals() else items
            subtotal = sum(item.get("price", 0) * item.get("quantity", 1) for item in items_to_use)
            return {
                "subtotal": subtotal,
                "discount": 0,
                "deliveryFee": 0,
                "total": subtotal,
                "message": f"Your total is £{subtotal:.2f}"
            }
        except:
            return {
                "error": True,
                "message": _get_message("total_error", language),
                "subtotal": 0,
                "total": 0
            }


def format_uk_phone(phone: str, language: str = "en") -> str:
    """
    Format phone number to accepted backend formats (international format for storage).
    Accepts: +447912345678, 07912345678, +998901234567, 901234567
    Also handles Uzbek STT transcriptions like "pilyus 9 9 8..." (pilyus = plus)
    Returns: Normalized international format (+44... or +998...)

    Args:
        phone: Phone number in any format
        language: Language code to determine number format (en/uz)
    """
    import re

    # Handle Uzbek STT transcription of "plus" -> "pilyus" or "plyus"
    phone = phone.lower().strip()
    if phone.startswith('pilyus') or phone.startswith('plyus'):
        # Replace Uzbek "pilyus/plyus" with "+"
        phone = '+' + phone[6:].strip()  # "pilyus " = 6 chars
    elif phone.startswith('plus'):
        phone = '+' + phone[4:].strip()  # "plus " = 4 chars

    # Remove spaces but keep + sign
    phone = phone.replace(' ', '')

    # If already in international format (+44 or +998), keep it
    if phone.startswith('+44') or phone.startswith('+998'):
        # Remove any non-digit except the leading +
        cleaned = '+' + re.sub(r'\D', '', phone[1:])
        return cleaned

    # Remove all non-digit characters
    digits = re.sub(r'\D', '', phone)

    # Convert to international format based on language and number pattern
    is_uzbek = language.lower().startswith('uz')

    if digits.startswith('44'):
        # Already has UK country code, add +
        return '+' + digits
    elif digits.startswith('998'):
        # Already has UZ country code, add +
        return '+' + digits
    elif digits.startswith('0') and len(digits) in [10, 11]:
        # UK local format: 07912345678 -> +447912345678
        return '+44' + digits[1:]
    elif is_uzbek and len(digits) == 9:
        # Uzbek local format (9 digits): 901234567 -> +998901234567
        return '+998' + digits
    elif is_uzbek and len(digits) == 12 and digits.startswith('998'):
        # Already correct UZ format without +
        return '+' + digits
    elif not is_uzbek and len(digits) == 10:
        # UK landline without leading 0: 2012345678 -> +442012345678
        return '+44' + digits
    else:
        # Unknown format, return with + if it looks complete
        if len(digits) >= 10:
            return '+' + digits
        return digits


def format_phone_for_display(phone: str, language: str = "en") -> str:
    """
    Format phone number for display to users (local format).
    UK: +447912345678 → 07912 345678
    UZ: +998902422054 → 90 242 20 54
    """
    import re

    # Remove all non-digit characters
    digits = re.sub(r'\D', '', phone)

    if language.lower().startswith('uz'):
        # Uzbek local format: 90 242 20 54 (no country code, no leading 0)
        if digits.startswith('998') and len(digits) >= 12:
            # +998902422054 → 90 242 20 54
            rest = digits[3:]  # Remove 998
            return f"{rest[0:2]} {rest[2:5]} {rest[5:7]} {rest[7:9]}"
        elif len(digits) == 9:
            # Already local: 902422054 → 90 242 20 54
            return f"{digits[0:2]} {digits[2:5]} {digits[5:7]} {digits[7:9]}"
    else:
        # UK local format: 07912 345678
        if digits.startswith('44') and len(digits) >= 12:
            # +447912345678 → 07912 345678
            rest = digits[2:]  # Remove 44
            return f"0{rest[0:4]} {rest[4:]}"
        elif digits.startswith('0') and len(digits) >= 10:
            # Already local: 07912345678 → 07912 345678
            return f"{digits[0:5]} {digits[5:]}"

    # Return as-is if can't format
    return phone


async def submit_order_impl(
    args: Dict[str, Any],
    shop_config: Dict[str, Any],
    state_manager: OrderStateManager,
    session: aiohttp.ClientSession,
    language: str = "en"
) -> Dict[str, Any]:
    """Submit completed order to backend"""
    try:
        order_data = args.get("order_data", {})

        # Extract shop_id - handle both ObjectId and string formats
        shop_id = shop_config.get("_id") or shop_config.get("id")
        if isinstance(shop_id, dict):
            shop_id = shop_id.get("$oid") or str(shop_id)
        elif shop_id:
            shop_id = str(shop_id)

        # Get full state for complete order (might be empty in console mode)
        state = state_manager.get_state() or {}

        # Format phone number to international standard (UK or Uzbek)
        raw_phone = order_data.get("customer_phone", "")
        formatted_phone = format_uk_phone(raw_phone, language)

        if raw_phone != formatted_phone:
            logger.info("phone_formatted", original=raw_phone, formatted=formatted_phone)

        # Build complete order payload with fallbacks
        payload = {
            "shopId": shop_id,
            "customerName": order_data.get("customer_name"),
            "customerPhone": formatted_phone,
            "orderType": order_data.get("order_type", "collection"),
            "items": order_data.get("items", []),
            "total": order_data.get("total", 0),
            "specialInstructions": order_data.get("special_instructions", "")
        }

        # Add discount information if available
        if order_data.get("subtotal") is not None:
            payload["subtotal"] = order_data["subtotal"]
        if order_data.get("discount") is not None:
            payload["discount"] = order_data["discount"]
        if order_data.get("discountApplied"):
            payload["discountApplied"] = order_data["discountApplied"]
        if order_data.get("deliveryFee") is not None:
            payload["deliveryFee"] = order_data["deliveryFee"]

        # Validate required fields with language-specific messages
        if not payload["customerName"]:
            return {
                "success": False,
                "message": _get_message("name_required", language)
            }

        if not payload["customerPhone"]:
            return {
                "success": False,
                "message": _get_message("phone_required", language)
            }

        # Validate phone number format based on language (UK: 10-11 digits, UZ: 12 digits with +998)
        # IMPORTANT: Validate the FORMATTED phone, not the raw input
        import re
        phone_digits = re.sub(r'\D', '', formatted_phone)

        # Determine expected phone format based on language
        if language.lower().startswith("uz"):
            # Uzbek phone: +998XXXXXXXXX = 12 digits total
            if len(phone_digits) != 12 or not phone_digits.startswith("998"):
                return {
                    "success": False,
                    "message": _get_message("phone_validation_uz", language, count=len(phone_digits))
                }
        else:
            # UK phone: 10-11 digits
            if len(phone_digits) < 10 or len(phone_digits) > 11:
                return {
                    "success": False,
                    "message": _get_message("phone_validation_uk", language, count=len(phone_digits))
                }

        if not payload["items"]:
            return {
                "success": False,
                "message": _get_message("order_empty", language)
            }

        # Add address if delivery
        if payload["orderType"] == "delivery":
            # For Uzbek locale, postcode is optional (use district name in address_line1)
            # For UK/EN locale, postcode is mandatory
            is_uzbek = language.lower().startswith("uz")

            postcode = order_data.get("postcode") or state.get("customer", {}).get("address", {}).get("postcode")
            address_line1 = order_data.get("address_line1", "")

            # Validate we have some form of address
            if not is_uzbek and not postcode:
                # UK requires postcode
                return {
                    "success": False,
                    "message": _get_message("postcode_required", language)
                }
            elif is_uzbek and not address_line1:
                # Uzbek requires at least address_line1 (district/street)
                return {
                    "success": False,
                    "message": _get_message("postcode_required", language)
                }

            # Build address object
            address = {}

            # Only add postcode if it exists (UK requires it, Uzbek doesn't)
            if postcode:
                address["postcode"] = postcode

            # Add address line 1 (required for both)
            if address_line1:
                address["line1"] = address_line1

            # Only add city if it has a value
            city = order_data.get("city")
            if city:
                address["city"] = city

            payload["address"] = address

        logger.info("submitting_order", payload=payload)

        # Submit to backend
        async with session.post(
            f"{config.backend_url}/api/orders",
            json=payload
        ) as response:
            result = await response.json()

            if result.get("success"):
                logger.info("order_submitted", order_id=result["order"]["id"])
                return {
                    "success": True,
                    "order_number": result["order"]["orderNumber"],
                    "order_id": result["order"]["id"],
                    "estimated_time": result["order"]["estimatedTime"],
                    "message": f"Order #{result['order']['orderNumber']} confirmed!"
                }
            else:
                logger.error("order_submission_failed", result=result)

                # Check if it's a phone validation error
                errors = result.get("errors", [])
                for error in errors:
                    if "customerPhone" in error.get("path", []):
                        return {
                            "success": False,
                            "message": _get_message("phone_format_error", language, phone=formatted_phone)
                        }

                return {
                    "success": False,
                    "message": _get_message("order_submit_error", language)
                }

    except Exception as e:
        logger.error("order_submission_error", error=str(e))
        return {
            "success": False,
            "message": _get_message("order_submit_generic_error", language)
        }


async def modify_order_impl(
    args: Dict[str, Any],
    shop_config: Dict[str, Any],
    _state_manager: OrderStateManager,
    session: aiohttp.ClientSession,
    language: str = "en"
) -> Dict[str, Any]:
    """Modify an existing order by adding/removing items or updating details"""
    try:
        customer_phone = args.get("customer_phone", "").strip()
        order_number = args.get("order_number")
        modification_type = args.get("modification_type", "items")  # items, instructions, address
        new_items = args.get("items")  # For item modifications
        special_instructions = args.get("special_instructions")  # For instruction updates
        address = args.get("address")  # For address updates

        # Format phone to UK/UZ standard
        formatted_phone = format_uk_phone(customer_phone, language)

        logger.info("modifying_order", phone=formatted_phone, order_number=order_number, type=modification_type)

        # Extract shop_id
        shop_id = shop_config.get("_id") or shop_config.get("id")
        if isinstance(shop_id, dict):
            shop_id = shop_id.get("$oid") or str(shop_id)
        elif shop_id:
            shop_id = str(shop_id)

        if not shop_id:
            logger.error("no_shop_id_for_modification")
            return {
                "success": False,
                "message": "Sorry, I'm having trouble accessing the system right now. Let me transfer you to someone who can help."
            }

        # Prepare authorization headers
        headers = {}
        if config.backend_api_key:
            headers['Authorization'] = f'Bearer {config.backend_api_key}'

        # Search for recent orders by phone number
        async with session.get(
            f"{config.backend_url}/api/orders",
            params={
                "shopId": shop_id,
                "search": formatted_phone,
                "limit": 5,
                "sortBy": "createdAt",
                "sortOrder": "desc"
            },
            headers=headers
        ) as response:
            if response.status != 200:
                logger.error("failed_to_search_orders_for_modification", status=response.status)
                return {
                    "success": False,
                    "message": "I'm having trouble finding your order. Let me transfer you to someone who can help."
                }

            data = await response.json()
            orders = data.get("orders", [])

            if not orders:
                return {
                    "success": False,
                    "message": "I couldn't find any recent orders for this phone number. Could you check the number is correct?"
                }

            # Filter to only modifiable orders (not delivered or cancelled)
            modifiable_orders = [
                order for order in orders
                if order.get("status") not in ["delivered", "cancelled"]
            ]

            if not modifiable_orders:
                return {
                    "success": False,
                    "message": "I found your previous orders, but they can't be modified anymore. Is there anything else I can help you with?"
                }

            # Find the target order
            target_order = None
            if order_number:
                for order in modifiable_orders:
                    if order.get("orderNumber") == int(order_number):
                        target_order = order
                        break

                if not target_order:
                    return {
                        "success": False,
                        "message": f"I couldn't find order #{order_number}. Your modifiable orders are: {', '.join(['#' + str(o.get('orderNumber')) for o in modifiable_orders])}."
                    }
            else:
                if len(modifiable_orders) == 1:
                    target_order = modifiable_orders[0]
                else:
                    order_list = ", ".join([f"#{o.get('orderNumber')}" for o in modifiable_orders])
                    return {
                        "success": False,
                        "needs_clarification": True,
                        "modifiable_orders": [o.get("orderNumber") for o in modifiable_orders],
                        "message": f"I found {len(modifiable_orders)} orders: {order_list}. Which one would you like to modify?"
                    }

            order_id = target_order.get("_id")
            order_num = target_order.get("orderNumber")
            order_status = target_order.get("status")
            current_items = target_order.get("items", [])

            # If no items provided, return current order for agent to review
            if modification_type == "items" and not new_items:
                logger.info("returning_current_order_for_review", order_number=order_num)
                # Format current items for display
                items_description = []
                for item in current_items:
                    qty = item.get("quantity", 1)
                    name = item.get("name", "")
                    size = item.get("size", "")
                    if size:
                        items_description.append(f"{qty} {size} {name}")
                    else:
                        items_description.append(f"{qty} {name}")

                return {
                    "success": False,
                    "current_order": {
                        "order_number": order_num,
                        "status": order_status,
                        "items": current_items,
                        "items_description": ", ".join(items_description),
                        "total": target_order.get("total")
                    },
                    "message": f"I found order #{order_num} with {', '.join(items_description)}. What would you like to add or remove?"
                }

            # Check if order is too far along for item modifications
            if modification_type == "items" and order_status in ["preparing", "ready", "out_for_delivery"]:
                return {
                    "success": False,
                    "message": f"Order #{order_num} is already {order_status}, so I can't change the items anymore. I can update special instructions or you can cancel and place a new order. What would you prefer?"
                }

            logger.info("attempting_modification", order_id=order_id, order_number=order_num, status=order_status)

            # Build modification payload
            modification_payload = {}
            if new_items:
                # Ensure all items have prices by looking them up in the menu
                menu = shop_config.get("menu", [])
                processed_items = []
                
                for item in new_items:
                    item_name = item.get("name", "").lower()
                    quantity = item.get("quantity", 1)
                    size = item.get("size", "").lower() if item.get("size") else None
                    price = item.get("price")
                    
                    # If price is missing, look it up in the menu
                    if price is None:
                        for menu_item in menu:
                            if item_name in menu_item.get("name", "").lower():
                                sizes = menu_item.get("sizes", {})
                                if sizes and size:
                                    # Item has sizes, get price for the specific size
                                    size_key = size if size in sizes else size.capitalize()
                                    price = sizes.get(size_key)
                                else:
                                    # No sizes, use base price
                                    price = menu_item.get("price")
                                break
                    
                    # If we still don't have a price, return an error
                    if price is None:
                        logger.error("item_price_not_found", item_name=item_name, size=size)
                        return {
                            "success": False,
                            "message": f"I couldn't find the price for {item_name}. Let me transfer you to someone who can help."
                        }
                    
                    # Build item dict with only non-empty fields
                    processed_item = {
                        "name": item.get("name"),
                        "quantity": quantity,
                        "price": price
                    }
                    
                    # Only add optional fields if they have values
                    if item.get("size"):
                        processed_item["size"] = item.get("size")
                    if item.get("specialInstructions"):
                        processed_item["specialInstructions"] = item.get("specialInstructions")
                    
                    processed_items.append(processed_item)
                
                modification_payload["items"] = processed_items
            if special_instructions is not None and special_instructions.strip():
                modification_payload["specialInstructions"] = special_instructions
            if address:
                modification_payload["address"] = address

            if not modification_payload:
                return {
                    "success": False,
                    "message": "I didn't receive any changes to make. What would you like to modify?"
                }

            # Call backend modification endpoint
            async with session.put(
                f"{config.backend_url}/api/orders/{order_id}/modify",
                json=modification_payload,
                headers=headers
            ) as modify_response:
                if modify_response.status != 200:
                    error_text = await modify_response.text()
                    logger.error("backend_modification_error", 
                                status=modify_response.status, 
                                response=error_text,
                                payload=modification_payload)
                
                result = await modify_response.json()

                if result.get("success"):
                    logger.info("order_modified_successfully", order_number=order_num)

                    modified_order = result.get("order", target_order)
                    changes = result.get("changes", [])
                    new_total = modified_order.get("total", target_order.get("total"))

                    return {
                        "success": True,
                        "order_number": order_num,
                        "new_total": new_total,
                        "changes": changes,
                        "message": f"I've updated order #{order_num}. {' '.join(changes)}. Your new total is £{new_total:.2f}. You'll receive a confirmation text shortly."
                    }
                else:
                    # Modification failed
                    error_message = result.get("message", "Unknown error")
                    logger.warning("order_modification_failed", order_number=order_num, error=error_message)

                    # Handle specific error cases
                    if "5 minutes" in error_message.lower() or "time" in error_message.lower():
                        return {
                            "success": False,
                            "message": f"Order #{order_num} has passed the modification window. Let me transfer you to the shop who can help."
                        }
                    elif "preparing" in error_message.lower() or "ready" in error_message.lower():
                        return {
                            "success": False,
                            "message": f"Order #{order_num} is already being prepared, so I can't change the items. I can update special instructions or you can cancel and reorder. What would you like?"
                        }
                    else:
                        return {
                            "success": False,
                            "message": f"I couldn't modify this order. Let me transfer you to someone who can help."
                        }

    except Exception as e:
        logger.error("modify_order_error", error=str(e))
        return {
            "success": False,
            "message": "Sorry, I'm having trouble modifying your order. Let me transfer you to someone who can help."
        }


async def cancel_order_impl(
    args: Dict[str, Any],
    shop_config: Dict[str, Any],
    _state_manager: OrderStateManager,
    session: aiohttp.ClientSession,
    language: str = "en"
) -> Dict[str, Any]:
    """Cancel an existing order by looking up customer's phone number"""
    try:
        customer_phone = args.get("customer_phone", "").strip()
        order_number = args.get("order_number")  # Optional - for confirmation
        reason = args.get("reason", "Customer requested cancellation via phone")

        # Format phone to UK/UZ standard
        formatted_phone = format_uk_phone(customer_phone, language)

        logger.info("cancelling_order", phone=formatted_phone, order_number=order_number)

        # Extract shop_id
        shop_id = shop_config.get("_id") or shop_config.get("id")
        if isinstance(shop_id, dict):
            shop_id = shop_id.get("$oid") or str(shop_id)
        elif shop_id:
            shop_id = str(shop_id)

        if not shop_id:
            logger.error("no_shop_id_for_cancellation")
            return {
                "success": False,
                "message": "Sorry, I'm having trouble accessing the system right now. Let me transfer you to someone who can help."
            }

        # Prepare authorization headers
        headers = {}
        if config.backend_api_key:
            headers['Authorization'] = f'Bearer {config.backend_api_key}'

        # Search for recent orders by phone number
        async with session.get(
            f"{config.backend_url}/api/orders",
            params={
                "shopId": shop_id,
                "search": formatted_phone,
                "limit": 5,
                "sortBy": "createdAt",
                "sortOrder": "desc"
            },
            headers=headers
        ) as response:
            if response.status != 200:
                logger.error("failed_to_search_orders", status=response.status)
                return {
                    "success": False,
                    "message": "I'm having trouble finding your order. Let me transfer you to someone who can help."
                }

            data = await response.json()
            orders = data.get("orders", [])

            if not orders:
                return {
                    "success": False,
                    "message": f"I couldn't find any recent orders for this phone number. Could you check the number is correct, or would you like me to transfer you to someone who can help?"
                }

            # Filter to only cancellable orders (not already delivered, cancelled, preparing, ready, or out for delivery)
            cancellable_orders = [
                order for order in orders
                if order.get("status") not in ["delivered", "cancelled", "preparing", "ready", "out_for_delivery"]
            ]

            if not cancellable_orders:
                # Check if there are any active orders that can't be cancelled
                active_non_cancellable = [
                    order for order in orders
                    if order.get("status") in ["preparing", "ready", "out_for_delivery"]
                ]

                if active_non_cancellable:
                    order_list = ", ".join([f"#{o.get('orderNumber')} ({o.get('status')})" for o in active_non_cancellable])
                    return {
                        "success": False,
                        "message": f"I found your order(s) {order_list}, but they're already being prepared or on the way. I can transfer you to the shop manager who can help you with this. Would you like me to do that?"
                    }

                return {
                    "success": False,
                    "message": "I found your previous orders, but they've already been completed or cancelled. Is there anything else I can help you with?"
                }

            # If order_number provided, find that specific order
            target_order = None
            if order_number:
                for order in cancellable_orders:
                    if order.get("orderNumber") == int(order_number):
                        target_order = order
                        break

                if not target_order:
                    # Order number doesn't match cancellable orders
                    return {
                        "success": False,
                        "message": f"I couldn't find order #{order_number} in your cancellable orders. Your cancellable orders are: {', '.join(['#' + str(o.get('orderNumber')) for o in cancellable_orders])}. Which one would you like to cancel?"
                    }
            else:
                # No order number - if there's only one cancellable order, use it
                if len(cancellable_orders) == 1:
                    target_order = cancellable_orders[0]
                else:
                    # Multiple cancellable orders - need clarification
                    order_list = ", ".join([f"#{o.get('orderNumber')}" for o in cancellable_orders])
                    return {
                        "success": False,
                        "needs_clarification": True,
                        "cancellable_orders": [o.get("orderNumber") for o in cancellable_orders],
                        "message": f"I found {len(cancellable_orders)} cancellable orders for this number: {order_list}. Which order number would you like to cancel?"
                    }

            # We have the target order - attempt cancellation
            order_id = target_order.get("_id")
            order_num = target_order.get("orderNumber")
            order_status = target_order.get("status")

            # Double-check the status before attempting cancellation
            if order_status in ["preparing", "ready", "out_for_delivery"]:
                logger.warning("order_not_cancellable", order_number=order_num, status=order_status)
                return {
                    "success": False,
                    "message": f"I'm sorry, but order #{order_num} is already {order_status.replace('_', ' ')}. I can transfer you to the shop manager who can help you with this. Would you like me to do that?"
                }

            logger.info("attempting_cancellation", order_id=order_id, order_number=order_num, status=order_status)

            async with session.post(
                f"{config.backend_url}/api/orders/{order_id}/cancel",
                json={"reason": reason},
                headers=headers
            ) as cancel_response:
                result = await cancel_response.json()

                if result.get("success"):
                    logger.info("order_cancelled_successfully", order_number=order_num)

                    # Get order details for confirmation
                    items_count = len(target_order.get("items", []))
                    total = target_order.get("total", 0)

                    return {
                        "success": True,
                        "order_number": order_num,
                        "total": total,
                        "items_count": items_count,
                        "message": f"I've cancelled order #{order_num} for £{total:.2f}. You should receive a confirmation text shortly. Is there anything else I can help you with?"
                    }
                else:
                    # Cancellation failed - get the reason from backend
                    error_message = result.get("message", "Unknown error")
                    logger.warning("order_cancellation_failed", order_number=order_num, error=error_message)

                    # Handle specific error cases
                    if "out for delivery" in error_message.lower():
                        return {
                            "success": False,
                            "message": f"I'm sorry, but order #{order_num} is already out for delivery. I can transfer you to a manager who may be able to contact the driver. Would you like me to do that?"
                        }
                    elif "5 minutes" in error_message.lower() or "time" in error_message.lower():
                        return {
                            "success": False,
                            "message": f"I'm sorry, but order #{order_num} has passed the cancellation window. Let me transfer you to the shop manager who can help you with this."
                        }
                    elif "delivered" in error_message.lower():
                        return {
                            "success": False,
                            "message": f"Order #{order_num} has already been delivered, so I can't cancel it. Is there something wrong with your order? Let me transfer you to someone who can help."
                        }
                    else:
                        # Generic error
                        return {
                            "success": False,
                            "message": f"I'm unable to cancel this order automatically. Let me transfer you to someone who can help. The system said: {error_message}"
                        }

    except Exception as e:
        logger.error("cancel_order_error", error=str(e))
        return {
            "success": False,
            "message": "Sorry, I'm having trouble cancelling your order. Let me transfer you to someone who can help right away."
        }


async def transfer_to_human_impl(
    args: Dict[str, Any],
    _shop_config: Dict[str, Any],
    state_manager: OrderStateManager,
    _session: aiohttp.ClientSession,
    language: str = "en"
) -> Dict[str, Any]:
    """Transfer call to human staff member"""
    try:
        reason = args.get("reason", "customer_request")

        logger.warning("transferring_to_human", reason=reason)

        # Update state
        state_manager.update_state({
            "transfer_requested": True,
            "transfer_reason": reason
        })

        return {
            "transferred": True,
            "message": _get_message("transfer_message", language)
        }

    except Exception as e:
        logger.error("transfer_error", error=str(e))
        return {
            "transferred": False,
            "message": _get_message("transfer_error", language)
        }


# Note: Function declarations are now handled by @function_tool decorator in pizza_agent.py
# This file now only contains implementation functions
