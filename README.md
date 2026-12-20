# LifePulse Server

REST API for LifePulse, a blood donation platform for Bangladesh. Built with Express, MongoDB, BetterAuth and Stripe.

Client repo: [blood-donate-client](https://github.com/mdriyan143/blood-donate-client)

## Run locally

```bash
npm install
cp .env.example .env     # then fill in the values
npm run dev
```

Other scripts:

| Command | What it does |
|---|---|
| `npm start` | Start the server |
| `npm run seed` | Create the admin account (`ADMIN_EMAIL`, `ADMIN_PASSWORD`). Add `-- --demo` for sample data |
| `npm run make-admin -- email` | Make an existing account an admin |

## Folders

The server uses a modular pattern. Each feature lives in its own folder under `modules/` and is split into routes, controller and service, plus a validation file where it checks user input:

```
index.js              app setup and route mounting
config/               database, auth, stripe
middleware/           token check, roles, rate limit
modules/
  requests/           (same layers in every module)
    request.routes.js       paths and middleware
    request.controller.js   reads the request, sends the response
    request.service.js      database logic
    request.validation.js   input checks
  users/  donors/  funds/  stats/  uploads/  contact/  chat/  geo/
utils/                shared constants, helpers and checks
data/                 districts and upazilas
```

## API

| Route | Access | Purpose |
|---|---|---|
| `GET /api/geo` | public | Districts and upazilas |
| `GET /api/donors/search` | public | Find donors by blood group and place |
| `GET /api/requests/pending` | public | Pending donation requests |
| `GET /api/stats/public` | public | Home page numbers |
| `POST /api/contact` | public | Send a message |
| `POST /api/chat` | public | Blood donation chatbot |
| `POST /api/uploads/avatar` | public | Upload an avatar to ImgBB |
| `/api/auth/*` | public | Sign up, sign in, sign out (BetterAuth) |
| `GET/PATCH /api/users/me` | user | Own profile |
| `/api/requests` | user | Create, edit, delete, donate, change status |
| `GET /api/funds`, `POST /api/funds/checkout`, `POST /api/funds/confirm` | user | Funding with Stripe |
| `POST /api/funds/webhook` | Stripe | Records paid sessions |
| `/api/users`, `/api/contact` (read) | admin | Manage users and read messages |
| `/api/stats/overview`, `/api/stats/timeline` | admin, volunteer | Dashboard numbers |

## Environment

See `.env.example`. `CLIENT_URL` can hold several addresses separated by commas, and the first one is used for Stripe redirects.

## Funding with Stripe

1. Put your test keys in `STRIPE_SECRET_KEY`.
2. Add a webhook to `/api/funds/webhook` for `checkout.session.completed` and set `STRIPE_WEBHOOK_SECRET`.
3. Test with card `4242 4242 4242 4242`.

The funding page also calls `/api/funds/confirm` after the redirect, so a payment is saved even if the webhook is not set up.

## npm packages

| Package | Used for |
|---|---|
| `express` | Web server and routing |
| `mongodb` | MongoDB driver |
| `better-auth` | Accounts, sessions and the JWT plugin |
| `jose` | Verifies the JWT on private routes |
| `stripe` | Stripe Checkout for funding |
| `cors` | Allows the client site to call the API |
| `helmet` | Secure HTTP headers |
| `express-rate-limit` | Limits requests per IP |
| `multer` | Reads avatar uploads |
| `dotenv` | Loads environment variables |
| `nodemon` | Restarts the server while developing |

## Deploy

The repo includes `vercel.json`, so it can be deployed to Vercel. It also runs on any Node host with `npm start`.
