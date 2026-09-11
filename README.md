# CloudFocus

CloudFocus is a small, end-to-end Focus Timer. A user can register or log in, name an activity, choose a duration, start an accurate timer, pause/resume/finish it, and return to persisted history after a refresh.

The product decisions and design authority are recorded in [PRODUCT_SPEC.md](./PRODUCT_SPEC.md); delivery tasks and acceptance criteria live in [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md).

## Stack

- Workspace: npm workspaces and Turborepo
- API: NestJS 11, TypeScript, Prisma, SQLite, JWT/Passport, class-validator, Swagger
- Web (`web/`): React 19, TypeScript, Vite, plain CSS
- Tests: Jest/Supertest and Vitest

## Architecture

The API is organized by feature. Controllers translate HTTP requests, services own authentication and session behavior, and Prisma owns persistence. Session transition rules live together in `SessionsService`; controllers never accept a browser-supplied `userId`.

The web client lives in `web/`. `api.ts` is the typed HTTP boundary, `timer.ts` derives remaining time from persisted timestamps, and `App.tsx` renders authentication, timer, and history states. There is intentionally no Redux, UI kit, or per-second API traffic.

## Setup

Requirements: Node.js 20+ and npm.

```bash
cp .env.example .env
npm install
npm run db:generate
npx prisma migrate deploy
```

Use a long random `JWT_SECRET` outside local development. The SQLite database is `prisma/dev.db` by default. Prisma migrations are committed under `prisma/migrations/`.

## Run locally

```bash
npm run dev
```

Turborepo starts the API and web development servers together. Use `npm run dev:api` or `npm --workspace web run dev` when you only need one app.

Open `http://localhost:5173`. The API runs on `http://localhost:3000`; Swagger is at `http://localhost:3000/docs`.

Frontend environment override:

```bash
VITE_API_URL=http://localhost:3000 npm run dev
```

## API

Public:

- `POST /auth/register`
- `POST /auth/login`

Bearer token required:

- `GET /auth/me`
- `GET /sessions`
- `GET /sessions/active`
- `GET /sessions/:id`
- `POST /sessions`
- `POST /sessions/:id/start`
- `POST /sessions/:id/pause`
- `POST /sessions/:id/resume`
- `POST /sessions/:id/finish`

Valid lifecycle: `IDLE → RUNNING ↔ PAUSED → FINISHED`. Expired running sessions are normalized from their timestamps, and every session query or mutation is scoped to the authenticated user.

## Quality gates

Everything through Turborepo:

```bash
npm run check
```

Individual workspace commands remain available:

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

The e2e test creates isolated users, exercises duplicate/invalid authentication, validates request input, checks ownership, and runs the complete session transition path.
