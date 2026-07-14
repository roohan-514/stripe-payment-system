<p align="center">
  <img src="https://img.shields.io/badge/Node.js-18%2B-339933?style=for-the-badge&logo=node.js" alt="Node.js"/>
  <img src="https://img.shields.io/badge/Express-4.x-000000?style=for-the-badge&logo=express" alt="Express"/>
  <img src="https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=for-the-badge&logo=mongodb" alt="MongoDB"/>
  <img src="https://img.shields.io/badge/Stripe-API-008CDD?style=for-the-badge&logo=stripe" alt="Stripe"/>
  <img src="https://img.shields.io/badge/JWT-Auth-000000?style=for-the-badge&logo=jsonwebtokens" alt="JWT"/>
  <img src="https://img.shields.io/github/stars/roohan-514/stripe-payment-system?style=for-the-badge" alt="Stars"/>
</p>

<h1 align="center">Stripe Payment & Subscription System</h1>

<p align="center">
  <em>Production-ready payment processing and subscription management with <b>Stripe</b>, <b>Node.js</b>, <b>Express</b>, and <b>MongoDB</b>.</em><br/>
  JWT auth, webhook handling, payment intents, full subscription lifecycle.
</p>

---

## Features

- User registration with automatic Stripe customer creation
- Payment Intents — create, confirm, full status tracking
- Subscription lifecycle — create, cancel, upgrade, reactivate
- Stripe webhooks — secure event processing with signature verification
- JWT authentication and role-based access (user/admin)
- Centralized error handling with Stripe-specific error mapping
- Full REST API with validation

---

## Project Structure

```
├── config/
│   ├── db.js              MongoDB connection
│   └── stripe.js           Stripe SDK initialization
├── middleware/
│   ├── auth.js             JWT auth & admin guard
│   └── errorHandler.js     Centralized error handler
├── models/
│   ├── User.js             Name, email, password, stripeCustomerId
│   ├── Subscription.js     Status, plan, period, cancel info
│   └── Payment.js          Amount, currency, status, metadata
├── routes/
│   ├── auth.js             Register, login, profile
│   ├── payments.js         Payment intent CRUD & history
│   ├── subscriptions.js    Subscription lifecycle
│   └── webhooks.js         Stripe event webhook receiver
├── .env.example
├── package.json
└── server.js
```

---

## Quick Start

```bash
# Clone
git clone https://github.com/roohan-514/stripe-payment-system.git
cd stripe-payment-system

# Install
npm install

# Configure
cp .env.example .env
```

Edit `.env`:

```env
STRIPE_SECRET_KEY=sk_test_xxxxxxxxxxxxxxxxxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxxxxxxxxx
MONGODB_URI=mongodb://localhost:27017/stripe-payment-system
JWT_SECRET=your_jwt_secret_key_here
PORT=3000
```

```bash
# Start
npm start        # production
npm run dev      # development with nodemon
```

The API runs at `http://localhost:3000`.

---

## API Reference

### Auth

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | Register a new user | No |
| POST | `/api/auth/login` | Login, returns JWT | No |
| GET | `/api/auth/me` | Get current user profile | Yes |

### Payments

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/payments/create-payment-intent` | Create Payment Intent | Yes |
| POST | `/api/payments/confirm` | Confirm Payment Intent | Yes |
| GET | `/api/payments/history` | Payment history | Yes |
| GET | `/api/payments/:id` | Get payment by ID | Yes |

### Subscriptions

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/subscriptions/create` | Create subscription | Yes |
| GET | `/api/subscriptions/status` | List subscriptions | Yes |
| GET | `/api/subscriptions/:id` | Get subscription | Yes |
| POST | `/api/subscriptions/:id/cancel` | Cancel at period end | Yes |
| POST | `/api/subscriptions/:id/upgrade` | Upgrade/downgrade plan | Yes |
| POST | `/api/subscriptions/:id/reactivate` | Reactivate cancelled | Yes |

### Webhooks

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/webhooks/stripe` | Stripe event receiver |

### Webhook Events Handled

| Event | Action |
|-------|--------|
| `payment_intent.succeeded` | Mark payment succeeded |
| `payment_intent.payment_failed` | Mark payment failed |
| `customer.subscription.created` | Sync subscription to DB |
| `customer.subscription.updated` | Sync subscription updates |
| `customer.subscription.deleted` | Mark canceled |
| `invoice.payment_succeeded` | Set subscription active |
| `invoice.payment_failed` | Set subscription past_due |

---

## Getting Stripe Keys

1. Go to [Stripe Dashboard > API Keys](https://dashboard.stripe.com/apikeys)
2. Copy your **Secret Key** (`sk_test_...`)
3. For webhook secret:
   ```bash
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```
   Or configure in Stripe Dashboard > Webhooks

---

## Example Usage

```bash
# Register
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name": "John Doe", "email": "john@example.com", "password": "password123"}'

# Create payment intent (use the JWT token from registration)
curl -X POST http://localhost:3000/api/payments/create-payment-intent \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"amount": 2000, "currency": "usd", "description": "Test payment"}'

# Create subscription
curl -X POST http://localhost:3000/api/subscriptions/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"priceId": "price_1QbCzvP7K1vA7H4fKj9mNqRz"}'
```

---

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Runtime | Node.js 18+ |
| Framework | Express.js |
| Database | MongoDB + Mongoose |
| Payments | Stripe API |
| Auth | JWT + bcryptjs |
| Validation | express-validator |

---

## License

MIT
