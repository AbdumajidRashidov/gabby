# Order Cancellation Policy

This document outlines the business rules and technical implementation for order cancellations in the Pizza Order Voice Agent system.

## Cancellation Rules

### 1. **Status-Based Restrictions**

#### Cannot Cancel:
- ✘ **Delivered orders** - Orders marked as `delivered` cannot be cancelled
- ✘ **Already cancelled orders** - Prevents duplicate cancellation attempts

#### Can Cancel:
- ✓ **Pending orders** - Can be cancelled at any time by shop owners or super admin
- ✓ **Confirmed orders** - Within time window (see below)
- ✓ **Preparing orders** - Within time window (see below)
- ✓ **Ready orders** - Within time window (see below)
- ✓ **Out for delivery** - Only by super admin with detailed reason

---

### 2. **Time Window Restrictions**

#### Shop Owners:
- **Within 5 minutes of order creation**: Can cancel any order (pending, confirmed, preparing, ready)
- **After 5 minutes**: Can only cancel if order is still in `pending` status
- **Rationale**: Prevents shop owners from cancelling orders after significant work has been done

#### Super Admin:
- **No time restrictions** - Can cancel at any stage
- **Rationale**: Super admin has ultimate authority for exceptional circumstances

---

### 3. **Delivery Order Special Rules**

#### Out for Delivery (`out_for_delivery` status):
- **Shop owners**: ❌ Cannot cancel (must contact driver or super admin)
- **Super admin**: ✅ Can cancel with mandatory detailed reason (minimum 10 characters)
- **Rationale**: Once a driver is dispatched, cancellation requires coordination

#### Error Message for Shop Owners:
```
"Cannot cancel delivery orders that are already out for delivery.
Please contact the driver or super admin."
```

#### Error Message for Super Admin (no reason):
```
"A detailed reason (minimum 10 characters) is required to
cancel an order out for delivery"
```

---

### 4. **Reason Field**

#### Optional for:
- Orders cancelled within 5 minutes
- Orders in `pending` status
- Collection orders (any status except delivered)

#### Required for:
- Delivery orders with status `out_for_delivery` (super admin only)
- Minimum 10 characters for detailed accountability

---

## Technical Implementation

### API Endpoint
```
POST /api/orders/:id/cancel
Authorization: Bearer <shop_api_key> or <super_admin_key>
```

### Request Body
```json
{
  "reason": "Customer requested cancellation - wrong address provided"
}
```

### Response (Success)
```json
{
  "success": true,
  "order": {
    "_id": "...",
    "orderNumber": 1042,
    "status": "cancelled",
    "specialInstructions": "Original instructions\n\nCancellation reason: Customer requested...",
    ...
  }
}
```

### Response (Error - Out for Delivery)
```json
{
  "success": false,
  "message": "Cannot cancel delivery orders that are already out for delivery. Please contact the driver or super admin."
}
```

### Response (Error - Time Window)
```json
{
  "success": false,
  "message": "Orders can only be cancelled within 5 minutes of placement or while in pending status. Please contact the shop for assistance."
}
```

---

## Order Cancellation Flow

```
┌─────────────────────────────────────────────────────┐
│         Order Cancellation Request                  │
│         POST /api/orders/:id/cancel                 │
└─────────────────────┬───────────────────────────────┘
                      │
                      ▼
        ┌─────────────────────────┐
        │   Authorization Check   │
        │   - Shop owner owns?    │
        │   - Super admin?        │
        └─────────┬───────────────┘
                  │
                  ▼
        ┌─────────────────────────┐
        │   Status Validation     │
        │   - Not delivered?      │
        │   - Not already         │
        │     cancelled?          │
        └─────────┬───────────────┘
                  │
                  ▼
        ┌─────────────────────────┐
        │   Delivery Order Check  │
        │   - Out for delivery?   │
        │   - Super admin only    │
        │   - Reason required?    │
        └─────────┬───────────────┘
                  │
                  ▼
        ┌─────────────────────────┐
        │   Time Window Check     │
        │   - Within 5 minutes?   │
        │   - Is pending?         │
        │   - Super admin bypass? │
        └─────────┬───────────────┘
                  │
                  ▼
        ┌─────────────────────────┐
        │   Update Order Status   │
        │   - status = cancelled  │
        │   - Append reason       │
        └─────────┬───────────────┘
                  │
                  ├─────────────────────────┐
                  │                         │
                  ▼                         ▼
        ┌──────────────────┐    ┌──────────────────┐
        │ Send SMS to      │    │ Emit Socket.io   │
        │ Customer         │    │ Event            │
        │ (via Queue)      │    │ order:cancelled  │
        └──────────────────┘    └──────────────────┘
                  │
                  ▼
        ┌─────────────────────────┐
        │   Log Cancellation      │
        │   - Order ID            │
        │   - Previous status     │
        │   - Cancelled by        │
        │   - Reason              │
        └─────────────────────────┘
```

---

## SMS Notification

When an order is cancelled, the customer receives an SMS:

```
Your order #1042 from [Shop Name] has been cancelled.

Reason: [Cancellation reason if provided]

If you have questions, please contact the shop at [shop phone].
```

---

## Real-time Updates

When an order is cancelled, a Socket.io event is emitted:

```javascript
io.to(`shop:${shopId}`).emit('order:cancelled', {
  _id: "...",
  orderNumber: 1042,
  status: "cancelled",
  // ... full order object
});
```

This allows:
- Dashboard to update in real-time
- Shop owner to see cancellation immediately
- Kitchen display to remove the order

---

## Logging

All cancellations are logged with full context:

```javascript
logger.info('Order cancelled', {
  orderId: order._id,
  orderNumber: order.orderNumber,
  previousStatus: 'preparing',
  orderType: 'delivery',
  reason: 'Customer requested cancellation',
  cancelledBy: 'super_admin', // or 'shop_owner'
});
```

---

## Frontend Integration

### Cancel Button Visibility

```typescript
const canCancel = (order: Order, user: User): boolean => {
  // Cannot cancel delivered or already cancelled
  if (order.status === 'delivered' || order.status === 'cancelled') {
    return false;
  }

  // Super admin can cancel anything
  if (user.isSuperAdmin) {
    return true;
  }

  // Out for delivery - shop owners cannot cancel
  if (order.orderType === 'delivery' && order.status === 'out_for_delivery') {
    return false;
  }

  // Within 5 minutes - shop owners can cancel
  const orderAge = Date.now() - new Date(order.createdAt).getTime();
  if (orderAge < 5 * 60 * 1000) {
    return true;
  }

  // After 5 minutes - only pending orders
  return order.status === 'pending';
};
```

### Cancel Handler

```typescript
const handleCancel = async (orderId: string) => {
  const reason = prompt('Enter cancellation reason (optional):');

  try {
    await cancelOrder(orderId, reason);
    toast.success('Order cancelled successfully');
  } catch (error) {
    toast.error(error.response?.data?.message || 'Failed to cancel order');
  }
};
```

---

## Testing Checklist

### Happy Path
- [ ] Shop owner cancels pending order within 5 minutes ✓
- [ ] Shop owner cancels confirmed order within 5 minutes ✓
- [ ] Super admin cancels any order at any time ✓
- [ ] Cancellation SMS is sent to customer ✓
- [ ] Socket event is emitted to shop ✓

### Edge Cases
- [ ] Shop owner attempts to cancel delivered order (should fail)
- [ ] Shop owner attempts to cancel order after 5 minutes (should fail unless pending)
- [ ] Shop owner attempts to cancel out-for-delivery order (should fail)
- [ ] Super admin cancels out-for-delivery without reason (should fail)
- [ ] Super admin cancels out-for-delivery with short reason <10 chars (should fail)
- [ ] Attempt to cancel already cancelled order (should fail)

### Authorization
- [ ] Shop owner A cannot cancel shop owner B's order
- [ ] Unauthenticated request is rejected
- [ ] Super admin can cancel any shop's order

---

## Future Enhancements

1. **Partial Refunds**: Track refund status for payment-integrated orders
2. **Cancellation Metrics**: Dashboard showing cancellation rates by shop/reason
3. **Customer Self-Cancellation**: Allow customers to cancel via SMS link
4. **Driver Notification**: Alert driver when out-for-delivery order is cancelled
5. **Cancellation Penalties**: Apply fee for late cancellations (business rule)

---

## Related Files

- `backend/src/routes/orders.ts:440-550` - Cancellation endpoint
- `backend/src/queues/sms.ts` - SMS notification handler
- `backend/src/services/sms.ts` - Twilio integration
- `dashboard/src/api/orders.ts` - Frontend API client
- `dashboard/src/hooks/useOrders.ts` - React Query hooks

---

## Configuration

### Time Window (Currently hardcoded)

To make this configurable per shop, add to `ShopSettings`:

```typescript
interface ShopSettings {
  // ... existing fields
  cancellationWindowMinutes?: number; // Default: 5
}
```

Then update the validation:
```typescript
const shop = await Shop.findById(order.shopId);
const windowMinutes = shop.settings.cancellationWindowMinutes || 5;
const timeWindow = windowMinutes * 60 * 1000;

if (!req.isSuperAdmin && orderAge > timeWindow && order.status !== 'pending') {
  // Reject cancellation
}
```
