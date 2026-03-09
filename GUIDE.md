# SYS-CRUM Server — Product Guide

> A simple overview of your backend system — what it does, how it's organized, and what each part is responsible for.

---

## What Is the Server?

The server is the **brain** of your SYS-CRUM application. It runs behind the scenes and handles:

- **User login & security** — Verifies passwords, issues login tokens, and controls who can access what
- **Storing all your data** — Products, orders, customers, inventory batches, and staff accounts are all saved in a MySQL database
- **Business rules** — When an order is placed, stock is automatically reduced. When a batch is received, stock is automatically increased. The server enforces these rules.
- **Serving data to the app** — When you open a page on the website, it asks the server for the latest data

---

## How It's Organized

The server has a clean separation of responsibilities:

```
What you see in the app          What happens on the server
─────────────────────────        ─────────────────────────────
Click "Add Product"         →    Route receives the request
                            →    Service validates & saves to database
                            →    Response sent back to the app
```

### The Main Parts

| Part            | What It Does                                                    |
|-----------------|-----------------------------------------------------------------|
| **Server**      | The main program that starts everything up and listens for requests |
| **Routes**      | Like a receptionist — receives requests and directs them to the right place |
| **Services**    | The workers — contain the actual logic (save, update, delete, calculate) |
| **Database**    | The filing cabinet — stores all your data permanently in MySQL   |
| **Middleware**   | Security guards — check if users are logged in and have permission |
| **Logger**      | A diary — writes down everything that happens for troubleshooting |

---

## Your Data

All your business data is stored in **9 database tables**:

| Table               | What It Stores                                    |
|---------------------|---------------------------------------------------|
| **Users**           | Admin and staff login accounts                    |
| **Products**        | Your perfume catalog (name, SKU, price, stock)    |
| **Customers**       | Customer records (name, phone, email)             |
| **Orders**          | Every order placed (customer info, payment, totals) |
| **Order Items**     | Which products are in each order                  |
| **Batches**         | Inventory batches when new stock arrives          |
| **Batch Items**     | Which products are in each batch                  |
| **Stock Adjustments** | Records of corrections, damages, or losses      |
| **Customer Counter** | Keeps track of the next customer ID number       |

### How Deletion Works

When you delete a product or order, it's **not permanently removed**. Instead, it moves to the **Recycle Bin** (a "soft delete"). You can:
- **Restore** it back to active status
- **Permanently delete** it from the Recycle Bin when you're sure

This protects you from accidental deletion.

---

## Security

### Login System
- Passwords are **encrypted** (hashed) — even someone with database access cannot read them
- After login, you receive a **token** (like a digital pass) that expires in 7 days
- Every request to the server includes this token to prove you're logged in

### Access Levels

| Role      | Can Do                                                 |
|-----------|--------------------------------------------------------|
| **Admin** | Everything — including managing staff accounts          |
| **Staff** | Everything except managing other staff accounts         |

### CORS Protection
The server only accepts requests from your approved website domains. Requests from unknown sources are blocked.

---

## What Happens Automatically

The server handles several things behind the scenes so you don't have to:

| When you...                     | The server automatically...                    |
|---------------------------------|------------------------------------------------|
| **Create an order**             | Reduces product stock by ordered quantities    |
| **Create an order with a new phone** | Creates the customer record              |
| **Receive a batch**             | Increases product stock by batch quantities    |
| **Record a stock correction**   | Adjusts the product stock accordingly          |
| **Record damage/loss**          | Reduces the product stock                      |
| **Delete a product or order**   | Moves it to recycle bin (not permanent)        |

---

## Server Features

### Logging
Everything the server does is recorded in log files:
- **app.log** — A complete diary of all activity
- **error.log** — Only problems and warnings

These help diagnose issues quickly if something goes wrong.

### Database Setup Tools
The server includes tools to set up a fresh database:
- **Migration** — Creates all the tables automatically
- **Seeder** — Creates the first admin account so you can log in

### Environment Configuration
All settings (database connection, allowed websites, admin email) are stored in a single `.env` configuration file. When moving to a new server, you only need to update this one file.

---

## Hosting

Your server is currently hosted on **Hostinger** at:
- **API URL:** `https://api.scentyoursoul.in`
- **Database:** MySQL on the same Hostinger account

### If You Need to Move Servers

1. Upload the server files to the new host
2. Update the `.env` file with new database credentials
3. Run the database setup command (`npm run setup`)
4. Point your domain to the new server

All your data lives in the database — as long as you have a database backup, nothing is lost.

---

## Quick Reference

| Item                 | Value                              |
|----------------------|------------------------------------|
| Technology           | Node.js + Express + MySQL          |
| API Base URL         | `https://api.scentyoursoul.in/api` |
| Default Admin Email  | `admin@scentyoursoul.in`           |
| Token Expiry         | 7 days                             |
| Total API Endpoints  | 30+                                |
| Database Tables      | 9                                  |
