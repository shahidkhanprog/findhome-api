# FindHome API

Express 5 API for the FindHome real-estate application. MongoDB access is handled through Prisma.

## Requirements

- Node.js 20 or newer
- MongoDB connection string

## Setup

```bash
npm install
cp .env.example .env
# Set DATABASE_URL, JWT_SECRET_KEY and CLIENT_URL in .env
npm run prisma:generate
npm run dev
```

The API is deployed at `https://findhome-api-itio.onrender.com/`. Override the port with `PORT` for local development.

## Scripts

- `npm run dev` — start with Nodemon
- `npm start` — start production server
- `npm run prisma:generate` — generate Prisma Client
- `npm run prisma:validate` — validate Prisma schema

## Structure

```text
api/
├── config/          # Environment and infrastructure configuration
├── controllers/     # HTTP request handlers and domain workflows
├── lib/             # Shared infrastructure clients (Prisma, email)
├── middleware/      # Authentication and HTTP middleware
├── prisma/          # Prisma schema and database configuration
├── routes/          # URL-to-controller mapping
├── App.js           # Express application composition (no listen side effect)
└── server.js        # Process entry point and graceful shutdown
```

## Existing API route prefixes

- `/api/auth`
- `/api/users`
- `/api/posts`
- `/api/saved-posts`
- `/api/contact`
- `/api/chats`
- `/api/messages`
- `/api/test`

A basic liveness endpoint is available at `/health`.

In production, the login token cookie is configured for cross-site HTTPS requests
(`SameSite=None; Secure`). Browser clients must send API requests with credentials
enabled, and `CLIENT_URL` must include the exact frontend origin.
The deployed Vercel origin `https://findhome-api-itio.onrender.com/` is also allowed.

## Environment variables

See `.env.example`. Never commit `.env` or real credentials. `CLIENT_URL` accepts a comma-separated list of allowed browser origins.

## Notes

This refactor preserves the existing route modules, controller exports, Prisma schema, and endpoint prefixes. It does not change the MongoDB data model. Review authentication and authorization rules before production deployment; in particular, protected resource access and role checks should be tested against the frontend's actual usage.
