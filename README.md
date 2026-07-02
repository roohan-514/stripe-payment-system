# Stripe Payment & Subscription Management System

A robust, production-ready payment and subscription management system integrated with the **Stripe API**. Built with **Node.js**, **Express**, and **MongoDB**, featuring JWT-based authentication, complete payment intent management, subscription lifecycle handling, and Stripe webhook event processing.

## Tech Stack

| Component        | Technology                              |
| ---------------- | --------------------------------------- |
| Runtime          | Node.js                                 |
| Framework        | Express.js                              |
| Database         | MongoDB + Mongoose ODM                  |
| Payment Gateway  | Stripe API                              |
| Authentication   | JSON Web Tokens (JWT)                   |
| Password Hashing | bcryptjs                                |
| Validation       | express-validator                       |

## Features

- **User Authentication** — Register and login with JWT-based auth; Stripe customer created on signup
- **Payment Processing** — Create, confirm, and manage Payment Intents with full status tracking
- **Subscription Management** — Create, cancel, upgrade, and reactivate subscriptions
- **Stripe Webhooks** — Secure webhook endpoint for async events (payment success/failure, subscription changes, invoice events)
- **Role-Based Access** — Admin middleware for protected routes
- **Error Handling** — Centralized error handling with Stripe-specific error mapping
- **Security** — Password hashing, token-based auth, Stripe signature verification

## Project Structure

```
stripe-payment-system/
├── config/
│   ├── db.js              # MongoDB connection
│   └── stripe.js           # Stripe SDK initialization
├── middleware/
│   ├── auth.js             # JWT authentication & admin guard
│   └── errorHandler.js     # Centralized error handler
├── models/
│   ├── User.js             # User schema (name, email, password, stripeCustomerId)
│   ├── Subscription.js     # Subscription schema (status, plan, period, cancel info)
│   └── Payment.js          # Payment schema (amount, currency, status, metadata)
├── routes/
│   ├── auth.js             # POST /register, POST /login, GET /me
│   ├── payments.js         # Payment intent CRUD & history
│   ├── subscriptions.js    # Subscription lifecycle endpoints
│   └── webhooks.js         # POST /stripe — webhook event handler
├── .env.example            # Environment variable template
├── .gitignore
├── package.json
└── server.js               # Express app entry point
```

## Installation & Setup

### Prerequisites

- **Node.js** v18+
- **MongoDB** (local or Atlas)
- **Stripe account** — Get your API keys at https://dashboard.stripe.com/apikeys

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/roohan-514/stripe-payment-system.git
cd stripe-payment-system

# 2. Install dependencies
npm install

# 3. Set environment variables
cp .env.example .env
```

**Edit `.env` with your values:**

```env
STRIPE_SECRET_KEY=sk_test_xxxxxxxxxxxxxxxxxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxxxxxxxxx
MONGODB_URI=mongodb://localhost:27017/stripe-payment-system
JWT_SECRET=your_jwt_secret_key_here
PORT=3000
```

### Obtain Stripe Keys

1. Go to [Stripe Dashboard > API Keys](https://dashboard.stripe.com/apikeys)
2. Copy your **Secret Key** (starts with `sk_test_` for test mode)
3. For webhook secret, use the Stripe CLI:
   ```bash
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```
   Or set one manually in the Stripe Dashboard > Webhooks.

```bash
# 4. Start the server
npm start        # production
npm run dev      # development (with nodemon)
```

The API will be available at `http://localhost:3000`.

## API Endpoints

### Authentication

| Method | Endpoint       | Description              | Auth Required |
| ------ | -------------- | ------------------------ | ------------- |
| POST   | `/api/auth/register` | Register a new user    | No            |
| POST   | `/api/auth/login`    | Login and get JWT token | No            |
| GET    | `/api/auth/me`       | Get current user profile | Yes           |

### Payments

| Method | Endpoint                          | Description                    | Auth Required |
| ------ | --------------------------------- | ------------------------------ | ------------- |
| POST   | `/api/payments/create-payment-intent` | Create a new Payment Intent | Yes           |
| POST   | `/api/payments/confirm`          | Confirm a Payment Intent       | Yes           |
| GET    | `/api/payments/history`          | Get user's payment history     | Yes           |
| GET    | `/api/payments/:id`              | Get payment by ID              | Yes           |

### Subscriptions

| Method | Endpoint                              | Description                      | Auth Required |
| ------ | ------------------------------------- | -------------------------------- | ------------- |
| POST   | `/api/subscriptions/create`          | Create a new subscription        | Yes           |
| GET    | `/api/subscriptions/status`          | List user's subscriptions        | Yes           |
| GET    | `/api/subscriptions/:id`             | Get subscription by ID           | Yes           |
| POST   | `/api/subscriptions/:id/cancel`      | Cancel subscription (at period end) | Yes        |
| POST   | `/api/subscriptions/:id/upgrade`     | Upgrade/downgrade plan           | Yes           |
| POST   | `/api/subscriptions/:id/reactivate`  | Reactivate a canceled subscription | Yes         |

### Webhooks

| Method | Endpoint              | Description                      |
| ------ | --------------------- | -------------------------------- |
| POST   | `/api/webhooks/stripe` | Stripe event webhook receiver    |

## Webhook Handling

The webhook endpoint at `/api/webhooks/stripe` processes these Stripe events:

| Event                              | Action                                                      |
| ---------------------------------- | ----------------------------------------------------------- |
| `payment_intent.succeeded`         | Updates payment status to `succeeded`                      |
| `payment_intent.payment_failed`    | Updates payment status to `failed`                          |
| `customer.subscription.created`    | Syncs subscription data to MongoDB                          |
| `customer.subscription.updated`    | Syncs subscription updates (status, period, cancel flags)   |
| `customer.subscription.deleted`    | Marks subscription as `canceled`                           |
| `invoice.payment_succeeded`        | Sets subscription status to `active`                       |
| `invoice.payment_failed`           | Sets subscription status to `past_due`                     |

## Usage Examples

### Register a User

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name": "John Doe", "email": "john@example.com", "password": "password123"}'
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "656d8f1a2b4c8e3f9a0b1234",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user"
  }
}
```

### Create a Payment Intent

```bash
curl -X POST http://localhost:3000/api/payments/create-payment-intent \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"amount": 2000, "currency": "usd", "description": "Test payment"}'
```

**Response:**
```json
{
  "clientSecret": "pi_3O..._secret_...",
  "paymentIntentId": "pi_3O...",
  "payment": {
    "_id": "656d8f1a...",
    "amount": 2000,
    "currency": "usd",
    "status": "requires_payment_method",
    ...
  }
}
```

### Create a Subscription

```bash
curl -X POST http://localhost:3000/api/subscriptions/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"priceId": "price_1QbCzvP7K1vA7H4fKj9mNqRz"}'
```

**Response:**
```json
{
  "subscription": {
    "_id": "656d8f1a...",
    "stripeSubscriptionId": "sub_1Qb...",
    "status": "incomplete",
    "plan": "price_1QbCzvP7K1vA7H4fKj9mNqRz",
    ...
  },
  "clientSecret": "pi_3O..._secret_..."
}
```

## License

MIT
