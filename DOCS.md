# SYS-CRUM Server — Technical Documentation

> Backend API for the SYS-CRUM inventory & order management system, built for **Scent Your Soul**.

---

## Tech Stack

| Component     | Technology              |
|---------------|-------------------------|
| Runtime       | Node.js (CommonJS)      |
| Framework     | Express 5               |
| Database      | MySQL (via mysql2/promise) |
| Auth          | JWT + bcryptjs          |
| ID Generation | uuid (v4)               |
| Env Config    | dotenv                  |

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Copy and configure environment
cp .env.example .env
#    Edit .env with your MySQL credentials

# 3. Create the database (MySQL CLI or phpMyAdmin)
CREATE DATABASE syscrum;

# 4. Run migration + seed in one command
npm run setup

# 5. Start the server
npm run dev       # development (auto-reload)
npm start         # production
```

### NPM Scripts

| Script         | Command                          | Purpose                      |
|----------------|----------------------------------|------------------------------|
| `npm start`    | `node server.js`                 | Production server            |
| `npm run dev`  | `nodemon server.js`              | Dev server with auto-reload  |
| `npm run migrate` | `node migrate.js`             | Create all database tables   |
| `npm run seed` | `node seed.js`                   | Seed default admin user      |
| `npm run setup`| `node migrate.js && node seed.js`| Full database setup          |
| `npm run build`| `echo ...`                       | No-op (for hosting platforms)|

---

## Environment Variables

```env
# Database
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=syscrum

# Server
PORT=3000

# Auth
JWT_SECRET=your-secret-key-here
JWT_EXPIRES_IN=7d
ADMIN_EMAIL=admin@scentyoursoul.in

# CORS — comma-separated allowed origins
ALLOWED_ORIGINS=http://localhost:5173,https://syscrum.scentyoursoul.in
```

---

## Project Structure

```
server/
├── server.js              # Entry point — Express app, middleware, startup
├── db.js                  # MySQL connection pool
├── logger.js              # File-based logger (logs/ directory)
├── migrate.js             # Database table creation (idempotent)
├── seed.js                # Admin user seeder
├── .env                   # Environment config (not committed)
│
├── middleware/
│   ├── auth.js            # JWT verification → sets req.user
│   └── adminOnly.js       # Requires req.user.role === "admin"
│
├── routes/
│   ├── auth.routes.js     # Login, current user
│   ├── products.routes.js # Product CRUD + soft delete + stock
│   ├── customers.routes.js# Customer lookup + upsert
│   ├── orders.routes.js   # Order CRUD + soft delete + recycle bin
│   ├── batches.routes.js  # Inventory batch creation
│   ├── adjustments.routes.js # Stock corrections/damage/loss
│   └── staff.routes.js    # Staff management (admin only)
│
├── services/
│   ├── auth.service.js
│   ├── products.service.js
│   ├── customers.service.js
│   ├── orders.service.js
│   ├── batches.service.js
│   ├── adjustments.service.js
│   └── staff.service.js
│
└── logs/                  # Auto-created at runtime
    ├── app.log            # All logs (info + warn + error)
    └── error.log          # Warnings and errors only
```

---

## Architecture

### Request Flow

```
Client Request
  → CORS check (ALLOWED_ORIGINS)
  → JSON body parser
  → Request logger (logs method, path, status, duration, origin)
  → authMiddleware (verifies JWT, attaches req.user)
  → adminOnly (if admin-required route)
  → Route Handler
  → Service Layer (business logic + database queries)
  → MySQL
```

### Key Patterns

- **Route → Service separation**: Routes handle HTTP (validation, status codes). Services handle business logic and database queries.
- **Soft deletes**: Products and Orders use a `deleted_at` timestamp instead of hard deletion. `NULL` = active, `NOT NULL` = in recycle bin.
- **Junction tables**: `order_items` and `batch_items` normalize the one-to-many relationship between orders/batches and their product line items.
- **Column aliasing**: MySQL columns use `snake_case`, but services return `camelCase` via SQL `AS` aliases so the frontend API contract is consistent.
- **Side effects on order creation**: Creating an order automatically upserts the customer and adjusts product stock.

---

## Database Schema

### Tables Overview

| Table              | Purpose                              | Key                 |
|--------------------|--------------------------------------|---------------------|
| `users`            | Admin and staff accounts             | `id` (UUID)         |
| `products`         | Product catalog with soft delete     | `id` (BIGINT)       |
| `customers`        | Customer records                     | `id` (e.g., "01")   |
| `customers_meta`   | Single-row counter for customer IDs  | `id` = 1 always     |
| `orders`           | Orders with soft delete              | `id` (BIGINT)       |
| `order_items`      | Products within an order (junction)  | `id` (AUTO_INCREMENT)|
| `batches`          | Inventory batch headers              | `batch_id` (string) |
| `batch_items`      | Products within a batch (junction)   | `id` (AUTO_INCREMENT)|
| `stock_adjustments`| Correction/damage/loss records       | `id` (BIGINT)       |

### ID Generation Strategy

| Entity    | ID Format                          | Example                    |
|-----------|------------------------------------|----------------------------|
| Users     | UUID v4                            | `a1b2c3d4-e5f6-...`       |
| Products  | `Date.now()` (epoch ms)            | `1771441053784`            |
| Customers | Zero-padded counter from `customers_meta` | `"01"`, `"02"`, `"15"` |
| Orders    | `Date.now()` (epoch ms)            | `1771441072931`            |
| Order ID  | Frontend-generated string          | `SYS-01-20250219-01`      |
| Batches   | `SYS-BID-DDMMYYYY-##`             | `SYS-BID-19022025-01`     |

---

## API Reference

All endpoints return JSON in the format:
```json
{ "success": true, "data": { ... } }
{ "success": false, "error": "Error message" }
```

### Authentication

| Method | Endpoint         | Auth | Description                    |
|--------|------------------|------|--------------------------------|
| POST   | `/api/auth/login`| No   | Login → returns JWT + user     |
| GET    | `/api/auth/me`   | Yes  | Get current authenticated user |

**Login request:**
```json
{ "email": "admin@scentyoursoul.in", "password": "..." }
```

**Login response:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbG...",
    "user": { "id": "...", "name": "Admin", "email": "...", "role": "admin" }
  }
}
```

**Auth header for all protected endpoints:**
```
Authorization: Bearer <token>
```

---

### Products

| Method | Endpoint                          | Description                          |
|--------|-----------------------------------|--------------------------------------|
| GET    | `/api/products`                   | List all active products             |
| GET    | `/api/products/recycle-bin`       | List soft-deleted products           |
| POST   | `/api/products`                   | Create product                       |
| POST   | `/api/products/bulk-import`       | Import array of products             |
| PUT    | `/api/products/:id`               | Update product fields                |
| PUT    | `/api/products/:id/stock`         | Set stock to exact value             |
| PUT    | `/api/products/:id/adjust-stock`  | Adjust stock by delta (+/-)          |
| DELETE | `/api/products/:id`               | Soft delete → recycle bin            |
| POST   | `/api/products/:id/restore`       | Restore from recycle bin             |
| DELETE | `/api/products/:id/permanent`     | Permanently delete from recycle bin  |

**Product object:**
```json
{
  "id": 1771441053784,
  "name": "Rose Perfume",
  "collection": "Floral",
  "variantValue": "50",
  "variantUnit": "ml",
  "sku": "FLR-ROSE-50",
  "price": "1200.00",
  "stock": 25
}
```

---

### Customers

| Method | Endpoint                       | Description                         |
|--------|--------------------------------|-------------------------------------|
| GET    | `/api/customers`               | List all customers                  |
| GET    | `/api/customers/phone/:phone`  | Find by phone number                |
| GET    | `/api/customers/:id`           | Get by ID                           |
| POST   | `/api/customers/upsert`        | Create if new, return if exists     |

**Upsert** matches on phone number. If customer exists, returns the existing record. If new, auto-generates the next ID from `customers_meta.counter`.

---

### Orders

| Method | Endpoint                           | Description                         |
|--------|------------------------------------|-------------------------------------|
| GET    | `/api/orders`                      | List all active orders (with items) |
| GET    | `/api/orders/recycle-bin`          | List soft-deleted orders            |
| GET    | `/api/orders/:orderId`             | Get single order by orderId         |
| POST   | `/api/orders`                      | Create order                        |
| PUT    | `/api/orders/:orderId`             | Update order                        |
| DELETE | `/api/orders/:orderId`             | Soft delete → recycle bin           |
| POST   | `/api/orders/:orderId/restore`     | Restore from recycle bin            |
| DELETE | `/api/orders/:orderId/permanent`   | Permanently delete                  |

**Side effects on POST `/api/orders`:**
1. Inserts `order_items` for each product in the `products` array
2. Upserts customer record (by phone) if customer info provided
3. Reduces product stock by each item's quantity

**Status derivation:** `Cash` → "Paid", `Credit` → "Credit", `Partial` → "Partial"

---

### Batches (Inventory Inbound)

| Method | Endpoint        | Description                             |
|--------|-----------------|-----------------------------------------|
| GET    | `/api/batches`  | List all batches with items             |
| POST   | `/api/batches`  | Create batch (auto-generates batchId)   |

**Side effect on POST:** Each item's `addedQty` is added to that product's stock.

**Batch ID format:** `SYS-BID-DDMMYYYY-##` (auto-increments ## per day)

---

### Stock Adjustments

| Method | Endpoint            | Description                              |
|--------|---------------------|------------------------------------------|
| GET    | `/api/adjustments`  | List all adjustments                     |
| POST   | `/api/adjustments`  | Record adjustment + update product stock |

**Adjustment types:**
- `Correction` → adds quantity to stock
- `Damage` / `Loss` → subtracts quantity from stock

**Request:** `{ "sku": "FLR-ROSE-50", "type": "Damage", "quantity": 2, "reason": "Broken in transit" }`

---

### Staff (Admin Only)

All staff endpoints require the `admin` role.

| Method | Endpoint          | Description            |
|--------|-------------------|------------------------|
| GET    | `/api/staff`      | List all staff         |
| GET    | `/api/staff/:id`  | Get staff member       |
| POST   | `/api/staff`      | Create staff account   |
| PUT    | `/api/staff/:id`  | Update staff           |
| DELETE | `/api/staff/:id`  | Delete staff           |

Staff have the same access as admins to all features **except** the staff management endpoints.

---

## Middleware Chain

### `auth.js` (JWT Verification)
- Reads `Authorization: Bearer <token>` header
- Verifies signature against `JWT_SECRET`
- Attaches decoded payload to `req.user` as `{ id, email, role }`
- Returns `401` if token missing or invalid

### `adminOnly.js` (Role Gate)
- Checks `req.user.role === "admin"`
- Returns `403 Forbidden` if not admin
- Used only on staff routes

---

## Logging

The logger writes to two files under `logs/`:

| File        | Contains                            |
|-------------|-------------------------------------|
| `app.log`   | All logs — info, warnings, errors   |
| `error.log` | Warnings and errors only            |

**Log format:**
```
[2026-02-19T05:16:31.281Z] [INFO] POST /api/auth/login 200 103ms [origin: https://syscrum.scentyoursoul.in]
[2026-02-19T05:14:59.786Z] [WARN] GET /api/products 401 1ms [origin: -]
[2026-02-19T04:38:37.547Z] [ERROR] Failed to start server
  Stack: Error: Access denied for user ...
```

If the `logs/` directory can't be created (permission issues on some hosts), the logger falls back to stdout/stderr only.

---

## Extending the Server

### Adding a New Module

1. **Create the service** — `services/newModule.service.js`
   - Export async functions that use `pool.query()` from `db.js`
   - Use SQL `AS` aliases to return camelCase field names

2. **Create the routes** — `routes/newModule.routes.js`
   - Import the service and `authMiddleware`
   - All handlers must be `async` with `try/catch`
   - Return `{ success: true, data }` or `{ success: false, error }`

3. **Mount in server.js**
   ```js
   app.use("/api/new-module", require("./routes/newModule.routes"));
   ```

4. **Add migration** — Add your `CREATE TABLE IF NOT EXISTS` to `migrate.js`

### Adding a New Table

Add a new `CREATE TABLE IF NOT EXISTS` statement to the `tables` array in `migrate.js`. The migration is idempotent — safe to run repeatedly.

---

## Deployment Notes

- **Hostinger Node.js hosting**: Set startup file to `server.js`, run `npm run setup` via SSH after first deploy
- **DB_HOST**: Use `127.0.0.1` instead of `localhost` on Hostinger (IPv6 resolution issue)
- **ALLOWED_ORIGINS**: Must include the exact frontend URL (with `https://`, no trailing slash)
- **Password in .env**: Avoid special characters like `|`, `:`, `+` or wrap in single quotes
- The `build` script in package.json is a no-op required by some hosting platforms
