# Flexible Discount System

## Overview
The Pizza Order Voice Agent now supports a flexible, configurable discount system. Shop owners can define multiple discount rules that are automatically applied to orders based on various conditions.

## Discount Types

### 1. Percentage Discount
Apply a percentage discount to the entire order or specific items.

**Example:**
```json
{
  "id": "collection-10",
  "name": "10% Collection Discount",
  "description": "Get 10% off when you collect your order",
  "enabled": true,
  "type": "percentage",
  "value": 10,
  "conditions": {
    "orderType": "collection"
  }
}
```

### 2. Fixed Amount Discount
Apply a fixed amount discount (e.g., £5 off).

**Example:**
```json
{
  "id": "5-off-30",
  "name": "£5 Off Orders Over £30",
  "description": "Spend £30 or more and get £5 off",
  "enabled": true,
  "type": "fixed_amount",
  "value": 5,
  "conditions": {
    "minSubtotal": 30
  }
}
```

### 3. Buy X Get Y (e.g., 2-for-1)
Get free items when buying a certain quantity.

**Example:**
```json
{
  "id": "tuesday-2for1",
  "name": "Tuesday 2-for-1 Pizza",
  "description": "Buy 2 pizzas, get the cheapest free on Tuesdays",
  "enabled": true,
  "type": "buy_x_get_y",
  "value": 0,
  "conditions": {
    "daysOfWeek": [2]
  },
  "buyXGetY": {
    "buyQuantity": 2,
    "getQuantity": 1,
    "itemNameContains": "pizza"
  }
}
```

## Conditions

Discounts can be conditional based on:

- **orderType**: Apply only to `delivery` or `collection` orders
- **minSubtotal**: Minimum order value required
- **daysOfWeek**: Array of days (0=Sunday, 1=Monday, ..., 6=Saturday)
- **category**: Apply to specific category (`pizza`, `sides`, `drinks`, `desserts`)
- **itemNameContains**: Apply to items containing specific text in their name

## Adding Discounts to Your Shop

### Via API

**Update shop with discounts:**
```bash
curl -X PUT http://localhost:3001/api/shops/YOUR_SHOP_ID \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "discounts": [
      {
        "id": "collection-10",
        "name": "10% Collection Discount",
        "description": "Get 10% off when you collect your order",
        "enabled": true,
        "type": "percentage",
        "value": 10,
        "conditions": {
          "orderType": "collection"
        }
      }
    ]
  }'
```

### Common Discount Examples

#### 1. Collection Discount (10% off)
```json
{
  "id": "collection-10",
  "name": "10% Collection Discount",
  "description": "Save 10% on collection orders",
  "enabled": true,
  "type": "percentage",
  "value": 10,
  "conditions": {
    "orderType": "collection"
  }
}
```

#### 2. Tuesday Pizza Deal
```json
{
  "id": "tuesday-pizza",
  "name": "Tuesday 2-for-1 Pizza",
  "description": "Buy 2 pizzas, get the cheapest one free",
  "enabled": true,
  "type": "buy_x_get_y",
  "value": 0,
  "conditions": {
    "daysOfWeek": [2]
  },
  "buyXGetY": {
    "buyQuantity": 2,
    "getQuantity": 1,
    "itemNameContains": "pizza"
  }
}
```

#### 3. Weekend Special (20% off pizzas)
```json
{
  "id": "weekend-pizza",
  "name": "Weekend Pizza Special",
  "description": "20% off all pizzas on weekends",
  "enabled": true,
  "type": "percentage",
  "value": 20,
  "conditions": {
    "daysOfWeek": [0, 6],
    "category": "pizza"
  }
}
```

#### 4. Large Order Discount
```json
{
  "id": "large-order",
  "name": "£10 Off Large Orders",
  "description": "Get £10 off orders over £50",
  "enabled": true,
  "type": "fixed_amount",
  "value": 10,
  "conditions": {
    "minSubtotal": 50
  }
}
```

## How Discounts Are Applied

1. **All matching discounts are applied**: If multiple discounts match the order conditions, they will all be applied
2. **Cheapest items discounted first**: For buy_x_get_y discounts, the cheapest matching items are discounted
3. **Discounts stack**: Multiple discounts can be combined (e.g., Tuesday deal + collection discount)
4. **Enabled check**: Only discounts with `enabled: true` are applied

## Migrating Existing Hardcoded Discounts

The old hardcoded discounts have been removed from `orders.ts`. To maintain the same functionality:

1. Add a 10% collection discount to your shop's discounts array
2. Add a Tuesday 2-for-1 pizza discount
3. Enable/disable or modify these discounts as needed through the API

## Disabling Discounts

To temporarily disable a discount without deleting it:

```bash
curl -X PUT http://localhost:3001/api/shops/YOUR_SHOP_ID \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "discounts": [
      {
        "id": "collection-10",
        "enabled": false,
        ...other fields
      }
    ]
  }'
```

## Special Features

### Free Garlic Bread
If a discount's name contains "free garlic bread", it will set the `freeGarlicBread` flag to `true` in the order calculation response.

**Example:**
```json
{
  "id": "free-garlic",
  "name": "Free Garlic Bread over £25",
  "description": "Get free garlic bread with orders over £25",
  "enabled": true,
  "type": "percentage",
  "value": 0,
  "conditions": {
    "minSubtotal": 25
  }
}
```
