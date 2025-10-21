import aiohttp
import structlog
from typing import Dict, Any
from state_manager import OrderStateManager
from config import config

logger = structlog.get_logger()


async def validate_postcode_impl(
    args: Dict[str, Any],
    shop_config: Dict[str, Any],
    state_manager: OrderStateManager,
    session: aiohttp.ClientSession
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
                "message": "Sorry, I'm having trouble processing your postcode right now. Would you like to collect instead?"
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
            "message": "Sorry, I couldn't check that postcode right now. Would you like to collect instead?"
        }


async def check_item_availability_impl(
    args: Dict[str, Any],
    shop_config: Dict[str, Any],
    _state_manager: OrderStateManager,
    _session: aiohttp.ClientSession
) -> Dict[str, Any]:
    """Check if menu item exists and get price"""
    try:
        item_name = args.get("item_name", "").lower().strip()
        size = args.get("size", "").lower().strip() if args.get("size") else None

        logger.info("checking_item", item_name=item_name, size=size)

        menu = shop_config.get("menu", [])

        # Search menu
        for item in menu:
            if item_name in item.get("name", "").lower():
                # Check if size is required
                sizes = item.get("sizes", {})

                if sizes:
                    if not size:
                        return {
                            "available": True,
                            "item": item,
                            "requires_size": True,
                            "available_sizes": list(sizes.keys()),
                            "message": f"What size {item['name']} would you like? We have {', '.join(sizes.keys())}."
                        }

                    # Check if requested size exists
                    if size in sizes or size.capitalize() in sizes:
                        size_key = size if size in sizes else size.capitalize()
                        return {
                            "available": True,
                            "item": item,
                            "size": size_key,
                            "price": sizes[size_key],
                            "message": f"Great! {size_key} {item['name']} is £{sizes[size_key]:.2f}."
                        }
                    else:
                        return {
                            "available": False,
                            "message": f"Sorry, we don't have {size} {item['name']}. We have {', '.join(sizes.keys())}."
                        }
                else:
                    # No size variants
                    return {
                        "available": True,
                        "item": item,
                        "price": item.get("price", 0),
                        "message": f"Great! {item['name']} is £{item.get('price', 0):.2f}."
                    }

        # Item not found
        logger.warning("item_not_found", item_name=item_name)
        return {
            "available": False,
            "message": f"Sorry, I couldn't find {item_name} on our menu. Would you like me to tell you what we have?"
        }

    except Exception as e:
        logger.error("item_check_error", error=str(e))
        return {
            "available": False,
            "message": "Sorry, I'm having trouble checking that item. Could you try again?"
        }


async def calculate_total_impl(
    args: Dict[str, Any],
    shop_config: Dict[str, Any],
    state_manager: OrderStateManager,
    session: aiohttp.ClientSession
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
                "message": "I need to check the prices first. Let me look up each item for you.",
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
                        "message": f"I need to verify the price for {item_name}. Let me check that for you.",
                        "subtotal": 0,
                        "total": 0
                    }

            processed_items.append({
                "name": item_name,
                "size": size.capitalize() if size else None,
                "quantity": quantity,
                "price": price
            })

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
                "message": "I'm having trouble calculating the total. Let me check those items again.",
                "subtotal": 0,
                "total": 0
            }


def format_uk_phone(phone: str) -> str:
    """Format UK phone number to backend format: 0XXXXXXXXXX (no spaces, no +44)"""
    import re

    # Remove all non-digit characters and spaces
    digits = re.sub(r'\D', '', phone)

    # Remove +44 prefix if present and add leading 0
    if digits.startswith('44'):
        digits = '0' + digits[2:]  # Replace 44 with 0

    # Ensure we have a leading 0
    if not digits.startswith('0'):
        digits = '0' + digits

    # Return digits only, no spaces or formatting
    # Valid UK numbers: 07XXXXXXXXX (11 digits mobile) or 01/02XXXXXXXXX (10-11 digits landline)
    return digits


async def submit_order_impl(
    args: Dict[str, Any],
    shop_config: Dict[str, Any],
    state_manager: OrderStateManager,
    session: aiohttp.ClientSession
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

        # Format phone number to UK standard
        raw_phone = order_data.get("customer_phone", "")
        formatted_phone = format_uk_phone(raw_phone)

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

        # Validate required fields
        if not payload["customerName"]:
            return {
                "success": False,
                "message": "I need your name to complete the order. What's your name?"
            }

        if not payload["customerPhone"]:
            return {
                "success": False,
                "message": "I need your phone number to complete the order. What's your phone number?"
            }

        # Validate phone number format (UK mobile should be 11 digits, landline 10-11)
        import re
        phone_digits = re.sub(r'\D', '', raw_phone)
        if len(phone_digits) < 10 or len(phone_digits) > 11:
            return {
                "success": False,
                "message": f"I have {len(phone_digits)} digits for your phone number, but UK numbers should be 10 or 11 digits. Could you please repeat your phone number?"
            }

        if not payload["items"]:
            return {
                "success": False,
                "message": "Your order is empty. What would you like to order?"
            }

        # Add address if delivery
        if payload["orderType"] == "delivery":
            postcode = order_data.get("postcode") or state.get("customer", {}).get("address", {}).get("postcode")
            if not postcode:
                return {
                    "success": False,
                    "message": "I need your postcode for delivery. What's your postcode?"
                }

            payload["address"] = {
                "postcode": postcode,
                "line1": order_data.get("address_line1", ""),
                "city": order_data.get("city", "")
            }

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
                            "message": f"There seems to be an issue with the phone number format. The number I have is {formatted_phone}. Could you please confirm your phone number again?"
                        }

                return {
                    "success": False,
                    "message": "Sorry, there was a problem placing your order. Let me transfer you to someone who can help."
                }

    except Exception as e:
        logger.error("order_submission_error", error=str(e))
        return {
            "success": False,
            "message": "Sorry, I couldn't complete your order. Let me get someone to help you."
        }


async def transfer_to_human_impl(
    args: Dict[str, Any],
    _shop_config: Dict[str, Any],
    state_manager: OrderStateManager,
    _session: aiohttp.ClientSession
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
            "message": "Let me transfer you to one of our team members who can help you with that."
        }

    except Exception as e:
        logger.error("transfer_error", error=str(e))
        return {
            "transferred": False,
            "message": "I'm having trouble transferring you. Please hold."
        }


# Note: Function declarations are now handled by @function_tool decorator in pizza_agent.py
# This file now only contains implementation functions
