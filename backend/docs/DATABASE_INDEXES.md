# Database Index Strategy

This document outlines the indexing strategy for optimal query performance in the Pizza Order Voice Agent application.

## Order Collection Indexes

### 1. **Unique Index: orderNumber**
```javascript
{ orderNumber: 1 } // unique: true
```
**Purpose:** Fast lookups by order number, ensures uniqueness
**Queries:** GET /api/orders/:id by order number
**Size:** ~8 bytes per document

---

### 2. **Compound Index: shopId + createdAt**
```javascript
{ shopId: 1, createdAt: -1 }
```
**Purpose:** List orders for a specific shop, sorted by date (most common query)
**Queries:**
- Shop owner viewing their orders
- GET /api/orders?shopId=XXX
**Sort:** Descending by createdAt (newest first)
**Cardinality:** High (shopId) + High (createdAt)

---

### 3. **Compound Index: shopId + status + createdAt**
```javascript
{ shopId: 1, status: 1, createdAt: -1 }
```
**Purpose:** Filter orders by shop and status with date sorting
**Queries:**
- GET /api/orders?shopId=XXX&status=pending
- Dashboard filtering by status
**Benefits:** Covers both shop-only and shop+status queries
**Cardinality:** High (shopId) + Medium (status: 7 values) + High (createdAt)

---

### 4. **Single Field Index: status**
```javascript
{ status: 1 }
```
**Purpose:** Super admin filtering across all shops by status
**Queries:**
- GET /api/orders?status=pending (no shopId)
- System monitoring for pending orders across all shops
**Cardinality:** Medium (7 possible values)

---

### 5. **Text Index: customerName + customerPhone**
```javascript
{ customerName: 'text', customerPhone: 'text' }
```
**Purpose:** Full-text search for customer information
**Queries:**
- GET /api/orders?search=John
- GET /api/orders?search=07700900123
**Features:**
- Case-insensitive by default
- Tokenizes on whitespace
- Supports partial word matching
**Note:** Only one text index per collection allowed

---

## Index Usage Patterns

### Common Query Patterns

#### 1. Shop Owner - List All Orders
```javascript
db.orders.find({ shopId: "123" })
  .sort({ createdAt: -1 })
  .limit(50)
```
**Index Used:** `{ shopId: 1, createdAt: -1 }`
**Performance:** O(log n) + O(50) - Very fast

---

#### 2. Shop Owner - Filter by Status
```javascript
db.orders.find({ shopId: "123", status: "pending" })
  .sort({ createdAt: -1 })
  .limit(50)
```
**Index Used:** `{ shopId: 1, status: 1, createdAt: -1 }`
**Performance:** O(log n) + O(50) - Very fast

---

#### 3. Super Admin - All Pending Orders
```javascript
db.orders.find({ status: "pending" })
  .sort({ createdAt: -1 })
  .limit(50)
```
**Index Used:** `{ status: 1 }` + in-memory sort
**Performance:** O(n) where n = pending orders - Acceptable

---

#### 4. Search by Customer Name
```javascript
db.orders.find({
  shopId: "123",
  $text: { $search: "John Smith" }
}).limit(50)
```
**Index Used:** Text index + `{ shopId: 1 }` for filtering
**Performance:** O(m) where m = matching documents - Good

---

#### 5. Search by Order Number
```javascript
db.orders.find({ orderNumber: 1042 })
```
**Index Used:** `{ orderNumber: 1 }` (unique)
**Performance:** O(1) - Instant

---

## Shop Collection Indexes

### Automatic Indexes from `unique: true`

#### 1. **Unique Index: phone**
```javascript
{ phone: 1 } // unique: true
```
**Purpose:** Prevent duplicate shop phone numbers
**Queries:** Shop creation validation

---

#### 2. **Unique Index: apiKey**
```javascript
{ apiKey: 1 } // unique: true
```
**Purpose:** Fast authentication lookups
**Queries:** Authentication middleware (every authenticated request)
**Critical:** This index is hit on EVERY API call

---

## Index Maintenance

### MongoDB Recommendations

1. **Monitor Index Usage**
   ```javascript
   db.orders.aggregate([{ $indexStats: {} }])
   ```

2. **Check Index Size**
   ```javascript
   db.orders.stats().indexSizes
   ```

3. **Identify Unused Indexes**
   - Indexes that haven't been used in 30+ days should be evaluated
   - Balance between query performance and write overhead

### Write Performance Impact

- **Each index adds ~10-20% overhead** to write operations (insert/update/delete)
- Current setup: 5 indexes on Order collection
- Estimated overhead: ~50-75% slower writes
- **Acceptable tradeoff** since this is a read-heavy application (90% reads, 10% writes)

---

## Production Deployment Checklist

### Before Deploying

- [ ] Ensure MongoDB version >= 4.0 (for text index improvements)
- [ ] Enable index building in background: `{ background: true }`
- [ ] Monitor index build progress: `db.currentOp()`

### After Deploying

- [ ] Verify all indexes created: `db.orders.getIndexes()`
- [ ] Run explain plans on common queries: `db.orders.find(...).explain("executionStats")`
- [ ] Monitor query performance with MongoDB Atlas Performance Advisor
- [ ] Set up alerts for slow queries (>100ms)

### Index Creation Commands

Run these in MongoDB shell if indexes aren't auto-created:

```javascript
// Orders collection
db.orders.createIndex({ shopId: 1, createdAt: -1 }, { background: true });
db.orders.createIndex({ shopId: 1, status: 1, createdAt: -1 }, { background: true });
db.orders.createIndex({ status: 1 }, { background: true });
db.orders.createIndex({ customerName: "text", customerPhone: "text" }, { background: true });

// Shops collection (should already exist via unique: true)
db.shops.createIndex({ phone: 1 }, { unique: true, background: true });
db.shops.createIndex({ apiKey: 1 }, { unique: true, background: true });
```

---

## Performance Metrics

### Expected Query Times (with indexes)

| Query Type | Without Index | With Index | Improvement |
|------------|---------------|------------|-------------|
| Order by ID | 50ms | 1ms | 50x faster |
| Shop orders (paginated) | 100ms | 5ms | 20x faster |
| Filter by status | 200ms | 10ms | 20x faster |
| Text search | 500ms | 25ms | 20x faster |
| Authentication (apiKey) | 30ms | 1ms | 30x faster |

### Monitoring Thresholds

- **Green:** < 10ms average query time
- **Yellow:** 10-50ms average query time
- **Red:** > 50ms average query time (investigate)

---

## Future Optimizations

### When to Add More Indexes

1. **Add `{ customerPhone: 1 }` if:**
   - Frequent lookups by phone only (without text search)
   - Need exact phone matching

2. **Add `{ createdAt: -1, status: 1 }` if:**
   - Super admin frequently views all orders by date

3. **Add `{ shopId: 1, orderType: 1 }` if:**
   - Analytics page filters by delivery vs collection frequently

### When to Consider Sharding

- **Orders > 10 million:** Consider sharding on `{ shopId: 1 }`
- **Shops > 100,000:** Consider sharding on `{ _id: 1 }` (default)

---

## References

- [MongoDB Index Documentation](https://docs.mongodb.com/manual/indexes/)
- [Text Index Documentation](https://docs.mongodb.com/manual/core/index-text/)
- [Compound Index Best Practices](https://docs.mongodb.com/manual/core/index-compound/)
