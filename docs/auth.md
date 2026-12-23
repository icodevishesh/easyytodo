# Authentication & Session Management

easyytodo uses MongoDB-backed accounts and signed JWT sessions. It does not
use Supabase in the current application.

## Stack

| Concern | Implementation |
|---|---|
| Account storage | MongoDB `users` collection |
| Password storage | bcrypt hashes created in `src/app/actions/auth.ts` |
| Session | HS256 JWT stored in an HttpOnly `session` cookie |
| Session lifetime | Seven days |
| Route protection | `src/proxy.ts`, run by Next.js 16 before requests |
| API authorization | `src/lib/api-auth.ts` |

## Session cookie

`src/lib/session.ts` signs the payload with `JWT_SECRET` using `jose`. It
contains `userId`, `email`, `name`, and an expiry. The cookie is configured with:

- `HttpOnly`
- `SameSite=Lax`
- `Secure` in production
- a seven-day expiry

Set `JWT_SECRET` to a strong random value in production. The code has a
development fallback, but that fallback must not be used for deployed data.

## Authentication flows

### Sign-up

`src/app/actions/auth.ts#signUp` requires a name, email, and password of at least
six characters. It lowercases the email, rejects existing users, hashes the
password with bcrypt, inserts a document into `users`, creates the JWT session,
and redirects to `/`.

### Sign-in

`src/app/actions/auth.ts#signIn` finds the user in MongoDB, verifies the bcrypt
password, creates the JWT session, and redirects to `/`.

### Sign-out

`src/app/actions/auth.ts#signOut` deletes the `session` cookie and redirects to
`/login`.

### Password reset

The demo forgot-password flow creates a short-lived reset JWT and stores it in
the HttpOnly `reset_token` cookie. It does not send email.

## Route protection

`src/proxy.ts` reads and verifies the `session` cookie:

- unauthenticated users are redirected to `/login` for protected pages;
- already-authenticated users are redirected from `/login` and `/signup` to `/`;
- `/forgot-password` is public;
- API routes return JSON authentication errors instead of redirecting.

API handlers call `requireUserId()` in `src/lib/api-auth.ts` so authorization
is enforced for individual requests rather than by a browser Supabase client.

## Data isolation

MongoDB queries use the authenticated `userId` in their filters. For example,
task reads and writes include `userId`, and the data functions update or delete
documents only when both `_id` and `userId` match.

The MongoDB connection and indexes are managed by `src/lib/mongodb.ts`.

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB connection URI |
| `MONGODB_DB` | No | Database name; defaults to `easytodo` |
| `JWT_SECRET` | Production: yes | Secret used to sign and verify session and password-reset JWTs |

The app does not read `NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, or `SUPABASE_SERVICE_ROLE_KEY`.
