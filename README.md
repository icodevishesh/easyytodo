# easyytodo

easyytodo is a Next.js 16 dashboard for tasks, weekly goals, Pomodoro sessions,
timers, job tracking, recruiters, and analytics.

## Local setup

Use npm; this repository has a `package-lock.json`.

```bash
npm install
cp .env.example .env
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The app requires MongoDB
and signs sessions with `JWT_SECRET`.

## Environment variables

Create `.env` in the repository root:

| Variable | Required | Used for |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB connection for users, tasks, goals, jobs, logs, and settings |
| `MONGODB_DB` | No | Database name; defaults to `easytodo` |
| `JWT_SECRET` | Production: yes | Signs the HttpOnly `session` cookie; use a strong random value |
| `REDIS_URL` | Queue mode only | Redis connection for BullMQ and rate limiting |
| `EXTRACTION_MODE` | No | `inline` (default) or `queue` |
| `API_KEY` | For AI extraction | Google Gemini API key |
| `APIFY_API_TOKEN` | For job scraping | Apify API token |

Example:

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB=easytodo
JWT_SECRET=replace-with-a-long-random-secret
EXTRACTION_MODE=inline
```

With `EXTRACTION_MODE=inline`, the Next.js process performs extraction after
responses. For `EXTRACTION_MODE=queue`, set `REDIS_URL` and
`EXTRACTION_MODE=queue` in `.env`, start Redis, then run:

```bash
npm run dev
npm run worker
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run the Vitest suite once |
| `npm run worker` | Run the BullMQ extraction worker in watch mode |
| `npx tsx scripts/seed-demo-todos.ts <email>` | Insert demo tasks for an existing user |

MongoDB indexes are created automatically by `src/lib/mongodb.ts` on first use.
