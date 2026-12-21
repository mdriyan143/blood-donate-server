# LifePulse — Backend API

LifePulse Server is the backend service for the LifePulse blood donation platform. It provides RESTful APIs for authentication, donor management, donation requests, funding, and other platform operations.

**Live API:** https://blood-donate-server-mdriyan143.vercel.app

**Frontend Repository:** https://github.com/mdriyan143/blood-donate-client

## Features

- **Authentication:** User registration, login, and session management with Better Auth.
- **JWT Authorization:** Token verification for protected API routes.
- **Role-Based Access Control:** Separate permissions for donors, volunteers, and administrators.
- **User Management:** Profile updates, account blocking, and role management.
- **Donor Management:** Search donors using blood group and location.
- **Donation Requests:** Create, retrieve, update, delete, and manage donation requests.
- **Donation Status:** Manage pending, in-progress, completed, and canceled requests.
- **Funding Management:** Stripe Checkout integration for platform contributions.
- **Payment Verification:** Confirm payments and process Stripe webhooks.
- **Avatar Upload:** Image uploads through ImgBB.
- **AI Chatbot:** AI-powered responses to general blood donation questions.
- **Geographic Data:** District and upazila information for Bangladesh.
- **Dashboard Statistics:** Donation and funding statistics.
- **Security:** Request validation, security headers, and rate limiting.

## Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | Runtime environment |
| Express.js | REST API framework |
| MongoDB | Database |
| Better Auth | Authentication |
| JWT / jose | Token verification |
| Stripe | Payment processing |
| ImgBB | Image hosting |
| Google Gemini API | AI chatbot |
| Helmet | HTTP security headers |
| CORS | Cross-origin configuration |
| Express Rate Limit | API rate limiting |
| Multer | File handling |
| dotenv | Environment configuration |

## Getting Started

### Prerequisites

- Node.js
- npm
- MongoDB database

### Installation

Clone the repository:

```bash
git clone https://github.com/mdriyan143/blood-donate-server.git
cd blood-donate-server
```

Install dependencies:

```bash
npm install
```

### Environment Variables

Create a `.env` file in the project root:

```env
PORT=5000

MONGODB_URI=your-mongodb-connection-string
DB_NAME=LifePulse

BETTER_AUTH_URL=http://localhost:3000
BETTER_AUTH_SECRET=your-secret-key

CLIENT_URL=http://localhost:3000
TRUST_PROXY=1

IMGBB_API_KEY=your-imgbb-api-key

STRIPE_SECRET_KEY=your-stripe-secret-key
STRIPE_WEBHOOK_SECRET=your-stripe-webhook-secret

GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-flash-latest

ADMIN_NAME=Site Admin
ADMIN_EMAIL=your-admin-email
ADMIN_PASSWORD=your-admin-password
```

Use your own credentials and keep the `.env` file out of version control.

### Run Development Server

```bash
npm run dev
```

### Available Commands

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm start` | Start production server |
| `npm run seed` | Create the initial admin account |
| `npm run make-admin -- email` | Promote an existing account to admin |

Add `-- --demo` to the seed command to generate sample data.

## API Overview

| Endpoint | Access | Description |
|---|---|---|
| `GET /api/geo` | Public | Retrieve geographic data |
| `GET /api/donors/search` | Public | Search blood donors |
| `GET /api/requests/pending` | Public | Retrieve pending requests |
| `GET /api/stats/public` | Public | Public platform statistics |
| `POST /api/contact` | Public | Submit contact messages |
| `POST /api/chat` | Public | AI chatbot |
| `POST /api/uploads/avatar` | Public | Upload user avatars |
| `/api/auth/*` | Public | Authentication operations |
| `GET/PATCH /api/users/me` | User | Manage own profile |
| `/api/requests` | User | Manage donation requests |
| `/api/funds` | User | Funding operations |
| `/api/users` | Admin | Manage users and roles |
| `/api/stats/overview` | Admin / Volunteer | Dashboard statistics |

## Project Structure

The backend follows a modular architecture, separating routes, controllers, services, and validation logic.

```text
config/       Database, authentication and payment setup
data/         District and upazila information
middleware/   Authentication, authorization and security
modules/
  requests/   Donation request management
  users/      User management
  donors/     Donor operations
  funds/      Payment and funding
  stats/      Dashboard statistics
  uploads/    Avatar uploads
  contact/    Contact messages
  chat/       AI chatbot
  geo/        Geographic data
utils/        Shared utilities and helpers

index.js      Application entry point
```

## Stripe Payment Setup

1. Add your Stripe test secret key to `STRIPE_SECRET_KEY`.
2. Configure a Stripe webhook pointing to `/api/funds/webhook`.
3. Subscribe to the `checkout.session.completed` event.
4. Add the webhook signing secret to `STRIPE_WEBHOOK_SECRET`.

For testing, use Stripe's test card:

```text
4242 4242 4242 4242
```

## Deployment

The backend is configured for deployment on Vercel.

Required production configuration:

- MongoDB connection string
- Better Auth secret and URL
- Frontend URL in `CLIENT_URL`
- Stripe credentials
- ImgBB API key
- Gemini API key

The server can also run on any compatible Node.js hosting provider using `npm start`.

## Related Repository

[LifePulse Client](https://github.com/mdriyan143/blood-donate-client)

---

LifePulse — A reliable backend for connecting blood donors with those in need.
