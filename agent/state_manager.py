import json
import redis
from typing import Dict, Any, List, Optional
import structlog

logger = structlog.get_logger()


class OrderStateManager:
    """Manages order state in Redis for active calls"""

    def __init__(self, redis_url: str, shop_id: str):
        self.redis_client = redis.from_url(redis_url, decode_responses=True)
        self.shop_id = shop_id
        self.call_sid = None
        self.state_key = None

    def initialize(self, call_sid: str) -> None:
        """Initialize new state for a call"""
        self.call_sid = call_sid
        self.state_key = f"call_state:{call_sid}"

        initial_state = {
            "shop_id": self.shop_id,
            "call_sid": call_sid,
            "items": [],
            "order_type": None,
            "customer": {
                "name": None,
                "phone": None,
                "address": {
                    "line1": None,
                    "city": None,
                    "postcode": None
                }
            },
            "special_instructions": "",
            "current_step": "greeting",
            "conversation_history": [],
            "failed_attempts": 0,
            "delivery_fee": 0,
            "total": 0
        }

        self.redis_client.setex(
            self.state_key,
            3600,  # 1 hour TTL
            json.dumps(initial_state)
        )
        logger.info("state_initialized", call_sid=call_sid, shop_id=self.shop_id)

    def get_state(self) -> Dict[str, Any]:
        """Retrieve current state"""
        if not self.state_key:
            raise ValueError("State not initialized")

        state_json = self.redis_client.get(self.state_key)
        if not state_json:
            logger.warning("state_not_found", key=self.state_key)
            return {}

        return json.loads(state_json)

    def update_state(self, updates: Dict[str, Any]) -> None:
        """Merge updates into current state"""
        current_state = self.get_state()
        current_state.update(updates)

        self.redis_client.setex(
            self.state_key,
            3600,
            json.dumps(current_state)
        )
        logger.debug("state_updated", updates=updates)

    def add_item(self, item: Dict[str, Any]) -> None:
        """Add item to order"""
        state = self.get_state()
        state["items"].append(item)
        self.redis_client.setex(
            self.state_key,
            3600,
            json.dumps(state)
        )
        logger.info("item_added", item=item)

    def remove_item(self, index: int) -> None:
        """Remove item by index"""
        state = self.get_state()
        if 0 <= index < len(state["items"]):
            removed = state["items"].pop(index)
            self.redis_client.setex(
                self.state_key,
                3600,
                json.dumps(state)
            )
            logger.info("item_removed", item=removed, index=index)

    def set_order_type(self, order_type: str) -> None:
        """Set delivery or collection"""
        if order_type not in ["delivery", "collection"]:
            raise ValueError(f"Invalid order type: {order_type}")

        self.update_state({"order_type": order_type})
        logger.info("order_type_set", order_type=order_type)

    def set_customer_info(self, name: str, phone: str) -> None:
        """Store customer details"""
        state = self.get_state()
        state["customer"]["name"] = name
        state["customer"]["phone"] = phone
        self.redis_client.setex(
            self.state_key,
            3600,
            json.dumps(state)
        )
        logger.info("customer_info_set", name=name)

    def set_delivery_postcode(self, postcode: str) -> None:
        """Store validated postcode"""
        state = self.get_state()

        # Handle empty state gracefully
        if not state:
            logger.warning("empty_state_cannot_set_postcode", postcode=postcode)
            return

        # Ensure customer structure exists
        if "customer" not in state:
            state["customer"] = {}
        if "address" not in state["customer"]:
            state["customer"]["address"] = {}

        state["customer"]["address"]["postcode"] = postcode
        self.redis_client.setex(
            self.state_key,
            3600,
            json.dumps(state)
        )
        logger.info("delivery_postcode_set", postcode=postcode)

    def increment_failed_attempts(self) -> int:
        """Increment and return failed understanding attempts"""
        state = self.get_state()
        state["failed_attempts"] = state.get("failed_attempts", 0) + 1
        self.redis_client.setex(
            self.state_key,
            3600,
            json.dumps(state)
        )
        return state["failed_attempts"]

    def reset_failed_attempts(self) -> None:
        """Reset failed attempts counter"""
        self.update_state({"failed_attempts": 0})

    def clear_state(self) -> None:
        """Delete state from Redis"""
        if self.state_key:
            self.redis_client.delete(self.state_key)
            logger.info("state_cleared", call_sid=self.call_sid)
