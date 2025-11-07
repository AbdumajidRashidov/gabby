import os
import aiohttp
import structlog
from typing import Optional, Annotated
from pydantic import Field
from livekit.agents import JobContext
from livekit.agents.llm import function_tool
from livekit.agents.voice import Agent, AgentSession, RunContext
from livekit.plugins import google

from config import config
from prompts import get_system_prompt
from state_manager import OrderStateManager
from agent_providers import create_stt_provider, create_tts_provider, create_vad_provider
from tools import (
    validate_postcode_impl,
    check_item_availability_impl,
    calculate_total_impl,
    submit_order_impl,
    modify_order_impl,
    cancel_order_impl,
    transfer_to_human_impl
)

logger = structlog.get_logger()


class PizzaOrderAgent(Agent):
    """Voice agent for taking pizza orders"""

    def __init__(self, shop_config: dict, state_manager: OrderStateManager, language: str = "en", caller_phone: str = None):
        self.shop_config = shop_config
        self.state_manager = state_manager
        self.language = language
        self.caller_phone = caller_phone  # Phone number customer is calling from
        self.http_session = None  # Will be created when needed

        logger.info("initializing_agent", language=language, shop_name=shop_config.get("name"), caller_phone=caller_phone)

        # Create language-specific providers
        stt_provider = create_stt_provider(language)
        tts_provider = create_tts_provider(language)
        vad_provider = create_vad_provider()

        super().__init__(
            instructions=get_system_prompt(shop_config, language),
            stt=stt_provider,
            llm=google.LLM(
                model=config.gemini_model,
                api_key=config.gemini_api_key,
            ),
            tts=tts_provider,
            vad=vad_provider
        )

    async def _get_http_session(self) -> aiohttp.ClientSession:
        """Get or create HTTP session with timeout"""
        if self.http_session is None or self.http_session.closed:
            timeout = aiohttp.ClientTimeout(total=30, connect=10, sock_read=30)
            self.http_session = aiohttp.ClientSession(timeout=timeout)
        return self.http_session

    @function_tool()
    async def validate_postcode(
        self,
        _context: RunContext,
        postcode: str,
    ) -> str:
        """Validate delivery address/postcode to check if we deliver to that area.

        Args:
            postcode: The postcode (UK: SW1A 2AA) or district name (Uzbek: Chilonzor, Yashnobod)
        """
        from locale_config import format_currency

        session = await self._get_http_session()
        result = await validate_postcode_impl(
            {"postcode": postcode},
            self.shop_config,
            self.state_manager,
            session,
            language=self.language
        )

        # Return the result for the LLM to use
        message = result.get("message", "")
        if result.get("valid"):
            delivery_fee_formatted = format_currency(result.get('deliveryFee', 2.50), self.language)
            if self.language.lower().startswith("uz"):
                message = f"Ajoyib! {postcode}ga yetkazib beramiz. Yetkazib berish to'lovi: {delivery_fee_formatted}"
            else:
                message = f"Great! We deliver to {postcode}. The delivery fee is {delivery_fee_formatted}."

        return message

    @function_tool()
    async def check_item_availability(
        self,
        _context: RunContext,
        item_name: str,
        size: Annotated[Optional[str], Field(default=None, description="Optional size (e.g., 'small', 'medium', 'large'). Not needed for items without sizes like drinks or sides.")] = None,
    ) -> str:
        """Check if a menu item is available and get its price.

        Args:
            item_name: The name of the menu item (e.g., 'Margherita', 'pepperoni pizza')
            size: Optional size (e.g., 'small', 'medium', 'large'). Not needed for items without sizes.
        """
        session = await self._get_http_session()
        result = await check_item_availability_impl(
            {"item_name": item_name, "size": size},
            self.shop_config,
            self.state_manager,
            session,
            language=self.language
        )

        # Message is already translated in the implementation
        return result.get("message", "")

    @function_tool()
    async def calculate_total(
        self,
        _context: RunContext,
        items: list,
    ) -> str:
        """Calculate the total price including deals, discounts, and delivery fees.

        Args:
            items: Array of order items. Each item should include: name (string), quantity (number), and optionally size (string) and price (number). If price is not provided, it will be looked up from the menu automatically.
        """
        session = await self._get_http_session()
        result = await calculate_total_impl(
            {"items": items},
            self.shop_config,
            self.state_manager,
            session,
            language=self.language
        )

        from locale_config import format_currency
        from uzbek_translations import translate_menu_items, translate_item_name

        total = result.get("total", 0)
        total_formatted = format_currency(total, self.language)

        # Translate menu items for Uzbek
        display_items = translate_menu_items(items, self.language)

        # Build item list for message
        item_descriptions = []
        for item in display_items:
            name = item.get("name", "")
            quantity = item.get("quantity", 1)
            size = item.get("size")

            if size:
                # Translate size as well
                if self.language.lower().startswith("uz"):
                    size_uz = translate_item_name(size)
                    item_descriptions.append(f"{quantity} ta {size_uz} {name}")
                else:
                    item_descriptions.append(f"{quantity} {size} {name}")
            else:
                item_descriptions.append(f"{quantity} ta {name}" if self.language.lower().startswith("uz") else f"{quantity} {name}")

        items_text = ", ".join(item_descriptions)

        # Language-specific messages
        if self.language.lower().startswith("uz"):
            message = f"Demak, {items_text}. Umumiy summa {total_formatted}"
            if result.get("discount", 0) > 0:
                discount_formatted = format_currency(result['discount'], self.language)
                message += f" (chegirma: {discount_formatted})"
            if result.get("deliveryFee", 0) > 0:
                delivery_formatted = format_currency(result['deliveryFee'], self.language)
                message += f" va yetkazib berish: {delivery_formatted}"
        else:
            message = f"So that's {items_text}. Your total comes to {total_formatted}"
            if result.get("discount", 0) > 0:
                discount_formatted = format_currency(result['discount'], self.language)
                message += f" (including a {discount_formatted} discount)"
            if result.get("deliveryFee", 0) > 0:
                delivery_formatted = format_currency(result['deliveryFee'], self.language)
                message += f" plus {delivery_formatted} delivery"

        return message

    @function_tool()
    async def submit_order(
        self,
        _context: RunContext,
        customer_name: str,
        customer_phone: str,
        order_type: Annotated[str, Field(description="MUST be EXACTLY 'delivery' or 'collection' (NOT 'pickup')")],
        items: list,
        total: float,
        postcode: Annotated[Optional[str], Field(default=None, description="Delivery postcode (REQUIRED for UK delivery orders, OPTIONAL for Uzbek delivery - leave empty if Uzbek)")] = None,
        address_line1: Annotated[Optional[str], Field(default=None, description="Delivery address line 1 (REQUIRED for Uzbek delivery - full address including district/street/house, OPTIONAL for UK)")] = None,
        city: Annotated[Optional[str], Field(default=None, description="Delivery city (optional)")] = None,
        special_instructions: Annotated[Optional[str], Field(default=None, description="Any special instructions for the order (optional)")] = None,
    ) -> str:
        """Submit the completed order to the system.

        Args:
            customer_name: Customer's full name
            customer_phone: Customer's phone number
            order_type: MUST be EXACTLY 'delivery' or 'collection' (use 'collection' for pickup/takeaway, NOT 'pickup')
            items: List of order items (each item should be an object with name, size, quantity, price)
            total: Total order amount in GBP/UZS
            postcode: Delivery postcode (REQUIRED for UK, leave empty for Uzbekistan)
            address_line1: Delivery address (REQUIRED for Uzbekistan with full address, optional for UK)
            city: Delivery city (optional)
            special_instructions: Any special instructions for the order (optional)
        """
        order_data = {
            "customer_name": customer_name,
            "customer_phone": customer_phone,
            "order_type": order_type,
            "items": items,
            "total": total,
            "postcode": postcode,
            "address_line1": address_line1,
            "city": city,
            "special_instructions": special_instructions
        }

        session = await self._get_http_session()
        result = await submit_order_impl(
            {"order_data": order_data},
            self.shop_config,
            self.state_manager,
            session,
            self.language  # Pass language for validation messages
        )

        message = result.get("message", "")
        if result.get("success"):
            # Mark order as submitted
            self.state_manager.update_state({"order_submitted": True})

        return message

    @function_tool()
    async def modify_order(
        self,
        _context: RunContext,
        customer_phone: str,
        order_number: Annotated[Optional[int], Field(default=None, description="Optional order number (if customer knows it)")] = None,
        items: Annotated[Optional[list], Field(default=None, description="COMPLETE list of ALL items for the final order (not just changes). Leave empty to retrieve current order first.")] = None,
        special_instructions: Annotated[Optional[str], Field(default=None, description="Updated special instructions")] = None,
    ) -> str:
        """Modify an existing order by changing items or instructions.

        IMPORTANT: When modifying items, you must pass the COMPLETE list of ALL items
        the customer wants in their order (existing items + new items - removed items).
        This function replaces the entire order, so:
        - To ADD items: include current items PLUS new items
        - To REMOVE items: include current items MINUS removed items
        - To REPLACE items: include new items instead of old ones

        First call with ONLY customer_phone (leave other parameters as None) to retrieve
        the current order, then build the complete merged list before calling again with items.

        Args:
            customer_phone: Customer's phone number to look up their order
            order_number: Optional order number (if customer knows it)
            items: COMPLETE list of ALL items for the final order (not just changes). Leave empty to retrieve current order.
            special_instructions: Updated special instructions
        """
        session = await self._get_http_session()

        # Determine modification type
        # - If only special_instructions provided (no items), it's an instructions-only update
        # - Otherwise, treat as items modification (including retrieval when items is None)
        if special_instructions and not items:
            mod_type = "instructions"
        else:
            mod_type = "items"

        result = await modify_order_impl(
            {
                "customer_phone": customer_phone,
                "order_number": order_number,
                "items": items,
                "special_instructions": special_instructions,
                "modification_type": mod_type
            },
            self.shop_config,
            self.state_manager,
            session,
            language=self.language
        )

        message = result.get("message", "")
        return message

    @function_tool()
    async def cancel_order(
        self,
        _context: RunContext,
        customer_phone: str,
        order_number: Annotated[Optional[int], Field(default=None, description="Optional order number for confirmation (if customer knows it)")] = None,
        reason: Annotated[Optional[str], Field(default=None, description="Optional reason for cancellation")] = None,
    ) -> str:
        """Cancel an existing order for the customer.

        Args:
            customer_phone: Customer's phone number to look up their order
            order_number: Optional order number for confirmation (if customer knows it)
            reason: Optional reason for cancellation
        """
        session = await self._get_http_session()
        result = await cancel_order_impl(
            {
                "customer_phone": customer_phone,
                "order_number": order_number,
                "reason": reason or "Customer requested cancellation via phone"
            },
            self.shop_config,
            self.state_manager,
            session,
            language=self.language
        )

        message = result.get("message", "")
        return message

    @function_tool()
    async def use_caller_phone(
        self,
        _context: RunContext,
    ) -> str:
        """Use the phone number the customer is calling from as their contact number.

        Call this when customer says "I'm calling from this number" or "use this number".

        Returns:
            The caller's phone number if available, or error message if not detected.
        """
        if self.caller_phone:
            logger.info("using_caller_phone", phone=self.caller_phone)
            # Import the display formatter
            import sys
            import os
            sys.path.append(os.path.dirname(os.path.abspath(__file__)))
            from tools import format_phone_for_display

            # Display in local format for user
            display_phone = format_phone_for_display(self.caller_phone, self.language)
            return f"Perfect! I have your number as {display_phone}."
        else:
            logger.warning("caller_phone_not_available")
            return "I'm sorry, I couldn't detect the number you're calling from. Could you please tell me your phone number?"

    @function_tool()
    async def transfer_to_human(
        self,
        _context: RunContext,
        reason: str,
    ) -> str:
        """Transfer the call to a human staff member.

        Args:
            reason: Reason for transfer (e.g., 'customer_request', 'failed_understanding', 'complex_order')
        """
        session = await self._get_http_session()
        result = await transfer_to_human_impl(
            {"reason": reason},
            self.shop_config,
            self.state_manager,
            session,
            language=self.language
        )

        message = result.get("message", "Let me transfer you to one of our team members.")
        return message

    async def on_enter(self):
        """Called when agent enters the session - greet the customer"""
        shop_name = self.shop_config.get('name', 'Pizza Shop')
        await self.session.generate_reply(
            instructions=f"Greet the customer warmly and introduce yourself as the {shop_name} order assistant. Offer to help them place an order."
        )


async def entrypoint(ctx: JobContext):
    """Main entry point for the LiveKit voice agent"""

    # Extract shop info from room metadata
    metadata = ctx.room.metadata
    shop_id = metadata.get("shopId") if metadata else None
    call_sid = metadata.get("callSid") if metadata else ctx.room.name
    caller_phone = metadata.get("customerPhone") if metadata else None

    # If no caller_phone (console mode), use TEST_CUSTOMER_PHONE for testing
    if not caller_phone:
        caller_phone = os.getenv("TEST_CUSTOMER_PHONE")
        if caller_phone:
            logger.info("using_test_customer_phone", phone=caller_phone)

    logger.info(
        "agent_started",
        room=ctx.room.name,
        shop_id=shop_id,
        call_sid=call_sid,
        caller_phone=caller_phone
    )

    # Fetch shop configuration from backend
    timeout = aiohttp.ClientTimeout(total=30, connect=10, sock_read=30)
    async with aiohttp.ClientSession(timeout=timeout) as temp_session:
        # If no shop_id (console mode), use fallback logic
        if not shop_id:
            logger.warning("no_shop_id_found", message="Using fallback for console/test mode")

            # Try to use TEST_SHOP_ID from environment
            shop_id = os.getenv("TEST_SHOP_ID")

            if shop_id:
                logger.info("using_test_shop_id", shop_id=shop_id)
            else:
                # Try to fetch first available shop from backend
                try:
                    headers = {}
                    if hasattr(config, 'backend_api_key') and config.backend_api_key:
                        headers['Authorization'] = f'Bearer {config.backend_api_key}'
                    
                    async with temp_session.get(
                        f"{config.backend_url}/api/shops",
                        headers=headers
                    ) as response:
                        if response.status == 200:
                            data = await response.json()
                            shops = data.get("shops", [])
                            if shops and len(shops) > 0:
                                shop_id = str(shops[0].get("_id"))
                                logger.info("using_first_available_shop", shop_id=shop_id, shop_name=shops[0].get("name"))
                            else:
                                logger.warning("no_shops_found", message="No shops in database")
                        else:
                            logger.warning("failed_to_list_shops", status=response.status)
                except Exception as e:
                    logger.error("failed_to_fetch_shops_list", error=str(e))

        # Fetch the actual shop configuration
        shop_config = None
        if shop_id:
            try:
                headers = {}
                if hasattr(config, 'backend_api_key') and config.backend_api_key:
                    headers['Authorization'] = f'Bearer {config.backend_api_key}'
                
                async with temp_session.get(
                    f"{config.backend_url}/api/shops/{shop_id}",
                    headers=headers
                ) as response:
                    if response.status == 200:
                        response_data = await response.json()
                        shop_config = response_data.get("shop", response_data)
                        logger.info("shop_config_loaded", shop_id=shop_id, shop_name=shop_config.get("name"))
                    else:
                        logger.warning("failed_to_fetch_shop", status=response.status, shop_id=shop_id)
            except Exception as e:
                logger.error("failed_to_fetch_shop", error=str(e), shop_id=shop_id)

        # Use fallback config if shop not found
        if not shop_config:
            logger.warning("using_fallback_config", message="No valid shop found, using default config")
            shop_config = {
                "name": "Pizza Shop",
                "menu": [],
                "deliveryAreas": [],
                "settings": {}
            }

    # Extract language from shop configuration
    language = shop_config.get("settings", {}).get("language", "en")
    logger.info("shop_language_detected", language=language, shop_name=shop_config.get("name"))

    # Initialize state manager
    state_manager = OrderStateManager(config.redis_url, shop_id)
    state_manager.initialize(call_sid)

    pizza_agent = None
    try:
        # Create agent session
        agent_session = AgentSession()

        # Create and start the pizza agent with language support
        pizza_agent = PizzaOrderAgent(
            shop_config=shop_config,
            state_manager=state_manager,
            language=language,
            caller_phone=caller_phone
        )

        await agent_session.start(
            agent=pizza_agent,
            room=ctx.room
        )

        logger.info("agent_session_started", call_sid=call_sid)

    except Exception as e:
        logger.error("agent_error", error=str(e), exc_info=True)
    finally:
        # Cleanup
        if pizza_agent and pizza_agent.http_session and not pizza_agent.http_session.closed:
            await pizza_agent.http_session.close()
        state_manager.clear_state()
        logger.info("agent_ended", call_sid=call_sid)
