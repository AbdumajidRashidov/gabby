# Voice Agent Order Cancellation Feature

This document describes the order cancellation functionality available through the voice agent.

## Overview

Customers can now cancel their orders by calling the pizza shop and speaking to the voice agent. The agent will:
- Look up orders by phone number
- Identify which order to cancel
- Attempt cancellation through the backend API
- Provide appropriate feedback based on success or failure

---

## How It Works

### Customer Flow

1. **Customer calls and states intent**
   - "I want to cancel my order"
   - "Can I cancel order number 1042?"
   - "I need to cancel the pizza I just ordered"

2. **Agent collects information**
   - Asks for phone number: "What's the phone number the order was placed under?"
   - Optionally asks for order number: "Do you know your order number?"

3. **Agent processes cancellation**
   - Looks up active orders for the phone number
   - If multiple orders exist, asks which one to cancel
   - Calls backend `/api/orders/:id/cancel` endpoint

4. **Agent confirms or explains**
   - **Success**: "I've cancelled order #1042 for £15.50. You should receive a confirmation text shortly."
   - **Multiple orders**: "I found 2 active orders: #1042 and #1043. Which one would you like to cancel?"
   - **Error**: Explains why and offers to transfer to human

---

## Technical Implementation

### Function Tool: `cancel_order()`

**Location**: `agent/pizza_agent.py:191-219`

**Parameters**:
- `customer_phone` (str, required): Phone number to search orders
- `order_number` (int, optional): Specific order number for confirmation
- `reason` (str, optional): Reason for cancellation

**Returns**:
```python
{
    "success": bool,
    "order_number": int,
    "total": float,
    "message": str,
    # Additional fields for error cases:
    "needs_clarification": bool,  # Multiple orders found
    "active_orders": [int],       # List of order numbers
}
```

### Implementation: `cancel_order_impl()`

**Location**: `agent/tools.py:407-565`

**Process**:

1. **Phone Number Formatting**
   - Converts phone to UK format (0XXXXXXXXXX)
   - Handles both UK mobile (11 digits) and landline (10-11 digits)

2. **Order Lookup**
   ```python
   GET /api/orders?shopId=XXX&search={phone}&limit=5&sortBy=createdAt&sortOrder=desc
   ```
   - Searches for orders by phone number
   - Filters to only active orders (not delivered/cancelled)

3. **Order Identification**
   - If `order_number` provided: Find that specific order
   - If only one active order: Use it automatically
   - If multiple active orders: Return list and ask for clarification

4. **Cancellation Attempt**
   ```python
   POST /api/orders/{orderId}/cancel
   Body: { "reason": "Customer requested cancellation via phone" }
   ```

5. **Error Handling**
   - Parses backend error messages
   - Returns user-friendly responses
   - Offers to transfer to human for unresolvable issues

---

## Error Scenarios

### 1. No Orders Found
**Backend Response**: No orders match the phone number

**Agent Response**:
```
"I couldn't find any recent orders for this phone number.
Could you check the number is correct, or would you like me to
transfer you to someone who can help?"
```

---

### 2. All Orders Already Completed
**Backend Response**: Orders exist but all are delivered/cancelled

**Agent Response**:
```
"I found your previous orders, but they've already been completed
or cancelled. Is there anything else I can help you with?"
```

---

### 3. Multiple Active Orders
**Backend Response**: Multiple active orders found, need clarification

**Agent Response**:
```
"I found 2 active orders for this number: #1042 and #1043.
Which order number would you like to cancel?"
```

**Follow-up**: Customer provides order number, agent retries

---

### 4. Out for Delivery
**Backend Response**:
```json
{
  "success": false,
  "message": "Cannot cancel delivery orders that are already out for delivery..."
}
```

**Agent Response**:
```
"I'm sorry, but order #1042 is already out for delivery.
I can transfer you to a manager who may be able to contact the driver.
Would you like me to do that?"
```

**Next Step**: If customer says yes, call `transfer_to_human("order_out_for_delivery")`

---

### 5. Time Window Passed
**Backend Response**:
```json
{
  "success": false,
  "message": "Orders can only be cancelled within 5 minutes of placement..."
}
```

**Agent Response**:
```
"I'm sorry, but order #1042 has passed the cancellation window.
Let me transfer you to the shop manager who can help you with this."
```

**Next Step**: Automatically calls `transfer_to_human("cancellation_time_window_passed")`

---

### 6. Already Delivered
**Backend Response**:
```json
{
  "success": false,
  "message": "Cannot cancel an order that has already been delivered"
}
```

**Agent Response**:
```
"Order #1042 has already been delivered, so I can't cancel it.
Is there something wrong with your order?
Let me transfer you to someone who can help."
```

**Next Step**: Calls `transfer_to_human("order_already_delivered_issue")`

---

### 7. System Error
**Backend Response**: HTTP error, network timeout, or unexpected response

**Agent Response**:
```
"Sorry, I'm having trouble cancelling your order.
Let me transfer you to someone who can help right away."
```

**Next Step**: Calls `transfer_to_human("cancellation_system_error")`

---

## Conversation Examples

### Example 1: Successful Cancellation (with order number)

```
Customer: "I need to cancel order 1042"
Agent: "I can help with that. What's the phone number for the order?"
Customer: "07912 345678"
Agent: [Calls cancel_order("07912345678", 1042)]
Agent: "I've cancelled order #1042 for £15.50. You should receive a
       confirmation text shortly. Is there anything else I can help you with?"
```

---

### Example 2: Successful Cancellation (without order number)

```
Customer: "I want to cancel my order"
Agent: "I can help with that. What's the phone number the order was placed under?"
Customer: "07700 900 123"
Agent: [Calls cancel_order("07700900123")]
Agent: "I've cancelled order #1089 for £22.00. You should receive a
       confirmation text shortly. Is there anything else I can help you with?"
```

---

### Example 3: Multiple Active Orders

```
Customer: "Cancel my order please"
Agent: "I can help with that. What's the phone number the order was placed under?"
Customer: "020 7946 0958"
Agent: [Calls cancel_order("02079460958")]
Agent: "I found 2 active orders for this number: #1042 and #1043.
       Which order number would you like to cancel?"
Customer: "1043"
Agent: [Calls cancel_order("02079460958", 1043)]
Agent: "I've cancelled order #1043 for £18.75. You should receive a
       confirmation text shortly."
```

---

### Example 4: Out for Delivery Error

```
Customer: "I need to cancel order 1042"
Agent: "I can help with that. What's the phone number for the order?"
Customer: "07912 345678"
Agent: [Calls cancel_order but gets error]
Agent: "I'm sorry, but order #1042 is already out for delivery.
       I can transfer you to a manager who may be able to contact the driver.
       Would you like me to do that?"
Customer: "Yes please"
Agent: [Calls transfer_to_human("order_out_for_delivery")]
Agent: "Let me transfer you to one of our team members who can help you with that."
```

---

### Example 5: No Orders Found

```
Customer: "Cancel my order"
Agent: "I can help with that. What's the phone number the order was placed under?"
Customer: "07700 900 999"
Agent: [Calls cancel_order but finds no orders]
Agent: "I couldn't find any recent orders for this phone number.
       Could you check the number is correct, or would you like me to
       transfer you to someone who can help?"
Customer: "Oh, I think I used a different number"
Agent: "Would you like to try the other number, or shall I transfer you to the shop?"
```

---

## Logging

All cancellation attempts are logged with full context:

```python
logger.info("cancelling_order", phone=formatted_phone, order_number=order_number)
logger.info("attempting_cancellation", order_id=order_id, order_number=order_num, status=order_status)
logger.info("order_cancelled_successfully", order_number=order_num)
logger.warning("order_cancellation_failed", order_number=order_num, error=error_message)
logger.error("cancel_order_error", error=str(e))
```

These logs help with:
- Debugging cancellation issues
- Tracking cancellation rates
- Understanding customer pain points
- Monitoring system performance

---

## Integration with Backend

### API Endpoints Used

1. **Search Orders**
   ```
   GET /api/orders
   Query: shopId, search (phone number), limit, sortBy, sortOrder
   ```

2. **Cancel Order**
   ```
   POST /api/orders/:id/cancel
   Body: { "reason": "Customer requested cancellation via phone" }
   ```

### Backend Business Rules

The backend enforces these rules (see `ORDER_CANCELLATION_POLICY.md`):

- ✅ Can cancel: pending, confirmed, preparing, ready (within time window)
- ❌ Cannot cancel: delivered, already cancelled
- ⚠️  Restricted: out_for_delivery (super admin only with reason)
- ⏰ Time window: 5 minutes for shop owners, unlimited for super admin

The voice agent respects these rules and provides appropriate feedback.

---

## Testing

### Manual Testing Scenarios

1. **Happy Path**
   - [ ] Cancel single active order without order number
   - [ ] Cancel specific order with order number
   - [ ] Receive confirmation SMS after cancellation

2. **Edge Cases**
   - [ ] Multiple active orders (clarification flow)
   - [ ] No orders found for phone number
   - [ ] All orders already completed
   - [ ] Wrong order number provided

3. **Error Handling**
   - [ ] Try to cancel out-for-delivery order
   - [ ] Try to cancel after 5-minute window
   - [ ] Try to cancel already delivered order
   - [ ] Network error / backend down

4. **Phone Number Variations**
   - [ ] UK mobile: 07912 345678
   - [ ] UK landline: 020 7946 0958
   - [ ] With +44 prefix: +44 7912 345678
   - [ ] No spaces: 07912345678

### Automated Testing

```python
# Test phone formatting
assert format_uk_phone("07912 345678") == "07912345678"
assert format_uk_phone("+44 7912 345678") == "07912345678"
assert format_uk_phone("020 7946 0958") == "02079460958"

# Test order lookup logic
# - Mock aiohttp response with orders
# - Verify active order filtering
# - Verify single vs multiple order handling

# Test error handling
# - Mock backend 400 errors
# - Verify appropriate message returned
# - Verify transfer_to_human called when needed
```

---

## Future Enhancements

1. **Partial Cancellation**
   - Allow cancelling specific items from an order
   - "I want to remove the garlic bread from my order"

2. **Refund Confirmation**
   - If payment was taken, confirm refund amount
   - "Your £15.50 will be refunded to your card within 3-5 business days"

3. **Cancellation Analytics**
   - Track most common cancellation reasons
   - Identify shops with high cancellation rates
   - Optimize prompts to reduce cancellations

4. **Proactive Cancellation**
   - If shop closes unexpectedly, agent can call customers to cancel
   - "Hi, this is {shop_name}. We're sorry but we need to cancel your order due to..."

5. **Modification Instead of Cancellation**
   - "Would you like to modify your order instead of cancelling?"
   - Agent can help change items, delivery address, etc.

---

## Related Files

- `agent/pizza_agent.py:191-219` - Function tool definition
- `agent/tools.py:407-565` - Implementation logic
- `agent/prompts.py:114-138` - Conversation flow instructions
- `backend/src/routes/orders.ts:440-550` - Backend cancellation endpoint
- `backend/docs/ORDER_CANCELLATION_POLICY.md` - Business rules

---

## Support

If customers report issues with voice cancellations:

1. Check agent logs for the call_sid
2. Look for `cancelling_order` and `order_cancellation_failed` entries
3. Verify backend API is responding correctly
4. Check if cancellation business rules are being enforced
5. Review customer's phone number format in database

For urgent issues, customers should be transferred to a human agent who can manually cancel orders in the dashboard.
