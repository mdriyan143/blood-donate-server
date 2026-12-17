# Raktosetu: Blood Donation Application (server)

REST API for Raktosetu, a platform that connects blood donors with people who need blood in Bangladesh.

- **Live site:** _not deployed yet, add the URL here_
- **Live API:** _not deployed yet, add the URL here_
- **Client repository:** https://github.com/mdriyan143/blood-donate-client

## Key features

- BetterAuth email and password accounts stored through the MongoDB adapter
- JWT verification on private APIs, with role (donor, volunteer, admin) and blocked-status checks read from the database on every request
- Donation requests with ownership rules and a guarded `pending → inprogress → done | canceled` workflow
- Public donor search that hides full email addresses from guests
- Stripe Checkout funding, confirmed with Stripe before it is recorded
- Dashboard totals and daily, weekly and monthly timelines (Asia/Dhaka)
- ImgBB avatar uploads with file signature, size and rate checks
- Chatbot using Google Gemini, with a built-in guide when no key is set or the service fails
- Contact messages with an admin inbox

## Tech stack and packages

Express 5, MongoDB, TypeScript, organised by module.

| Package | Used for |
|---|---|
| `express`, `cors`, `helmet`, `compression` | HTTP server and security headers |
| `express-rate-limit` | Limits on public endpoints |
| `better-auth` | Authentication, MongoDB adapter, JWT plugin |
| `jose` | JWT verification |
| `mongodb` | Database driver |
| `zod` | Input and environment validation |
| `stripe` | Payments |
| `multer` | Image upload parsing |
| `dotenv` | Environment variables |
| `typescript`, `tsx`, `vitest`, `supertest` | Development and tests |

## Run locally

Needs Node 20.19+ and MongoDB.

```bash
npm install
cp .env.example .env     # fill in the values
npm run seed             # creates the admin from ADMIN_EMAIL and ADMIN_PASSWORD
npm run dev              # http://localhost:5000
```

`npm run seed -- --demo` also adds sample donors and requests; set `DEMO_PASSWORD` first. Use demo data on test databases only.

### Make a user admin

Either run `npm run make-admin -- person@example.com`, or edit the database directly:

```js
db.user.updateOne({ email: "person@example.com" }, { $set: { role: "admin" } })
```

## Environment variables

See `.env.example`. Required: `MONGODB_URI`, `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `CLIENT_URL`.

| Variable | Without it |
|---|---|
| `IMGBB_API_KEY` | Avatar upload fails, so **nobody can register** |
| `STRIPE_SECRET_KEY` | Funding is unavailable |
| `STRIPE_WEBHOOK_SECRET` | Payments are confirmed only when the donor returns to the site |
| `GEMINI_API_KEY` | The chatbot answers from its built-in guide, not from AI |

`BETTER_AUTH_URL` is the **client** URL, because the client proxies `/api/*` to this server.

## API

Private routes need `Authorization: Bearer <jwt>`; get the token from `GET /api/auth/token` while signed in.

| Method and path | Access |
|---|---|
| `/api/auth/*` | BetterAuth |
| `GET /api/health`, `GET /api/geo` | Public |
| `GET /api/donors/search?bloodGroup&district&upazila` | Public |
| `GET /api/requests/pending` | Public |
| `GET /api/requests/mine`, `GET /api/requests/:id` | Signed in |
| `POST /api/requests`, `PATCH /api/requests/:id/donate` | Signed in, not blocked |
| `PATCH`, `DELETE /api/requests/:id` | Owner or admin |
| `PATCH /api/requests/:id/status` | Owner, volunteer or admin |
| `GET /api/requests` | Volunteer or admin |
| `GET`, `PATCH /api/users/me` | Signed in |
| `GET /api/users`, `PATCH /api/users/:id/status`, `/role` | Admin |
| `GET /api/funds`, `POST /api/funds/checkout`, `/confirm` | Signed in |
| `POST /api/funds/webhook` | Stripe signature |
| `GET /api/stats/public` | Public |
| `GET /api/stats/mine` | Signed in |
| `GET /api/stats/overview`, `/timeline?range=` | Volunteer or admin |
| `POST /api/uploads/avatar`, `POST /api/chat`, `POST /api/contact` | Public, rate limited |
| `GET`, `DELETE /api/contact` | Admin |

## Tests

```bash
npm test
```

Needs MongoDB on `127.0.0.1:27017` (or `TEST_MONGODB_URI`) and uses the `raktosetu_test` database, which it drops. Stripe and ImgBB are replaced by local stand-ins.

To run the app without real keys, start `npm run mocks` and set `IMGBB_API_KEY=mock`, `IMGBB_UPLOAD_URL=http://127.0.0.1:4570/1/upload`, `STRIPE_SECRET_KEY=sk_test_mock`, `STRIPE_API_BASE=http://127.0.0.1:4570`. Never set these in production.

## Deploy

1. Create a MongoDB Atlas cluster and allow connections from your host.
2. Get keys: [ImgBB](https://api.imgbb.com), [Stripe test mode](https://dashboard.stripe.com/test/apikeys), [Gemini](https://aistudio.google.com/apikey).
3. **Render:** New → Blueprint → this repository (`render.yaml`), then enter the variables. **Vercel:** import the repository (`vercel.json`), add the variables plus `TRUST_PROXY=2` and `NODEJS_HELPERS=0`.
4. Optional: add a Stripe webhook to `https://<client>/api/funds/webhook` for `checkout.session.completed` and `checkout.session.async_payment_succeeded`.
5. Run `npm run seed` once from your machine with the production `MONGODB_URI` to create the admin.

On Render's free plan the first request after a quiet period can take close to a minute.

## Structure

```
src/
  config/        environment and constants
  lib/           database, auth, Stripe
  middlewares/   JWT, roles, errors, rate limits
  modules/       one folder per feature
  scripts/       seed and make-admin
tests/           API tests and service stand-ins
```
