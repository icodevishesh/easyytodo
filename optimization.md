# Performance Optimization Guide

Findings from a pass over the codebase, ordered by impact. Each item has the
problem, why it's slow, and a pointer on how to approach the fix — implement
it yourself so it sticks.

---

## 1. Full dashboard refetch after every mutation (highest impact)

**Where:** `src/app/(dashboard)/dashboard-provider.tsx` — `moveTodo` (line 144),
`removeTodo` (line 166), `removeGoal` (line 184). Also `saveTodo` in
`src/app/(dashboard)/page.tsx` (line 109) and `saveGoal` in
`src/app/(dashboard)/goals/page.tsx` (line 98).

**Problem:** Each of these already does an optimistic local state update
(`setTodos(prev => ...)`), then calls the real mutation, and then calls
`await fetchAll()` anyway. `fetchAll` → `getDashboardData` runs 3 parallel
queries (`getRecentTodos`, `getHistoryTodos`, `getWeeklyGoals`) + a sessions
query + an aggregation. So a single checkbox click triggers ~5-6 queries
server-side, on top of the write itself. The optimistic update becomes
pointless busywork since you immediately overwrite it with a full refetch.

**How to fix:**
- Trust the optimistic update as the final state on success. Only resync
  from the server on the `catch` branch (which you already do — you restore
  `originalTodos`/`originalGoals`). Remove the `await fetchAll()` call from
  the happy path in `moveTodo`, `removeTodo`, `removeGoal`.
- For `recalcGoalCompletion` cases (a todo linked to a goal), the goal's
  `completionPercentage` changes server-side but your optimistic update
  doesn't reflect that locally. Options: (a) compute the new percentage
  client-side the same way `recalcGoalCompletion` does and patch `goals`
  state directly, or (b) have `updateTodo`/`deleteTodo` server actions
  return the updated goal percentage so the client can patch state without
  a full refetch.
- For `saveTodo`/`saveGoal`, same idea — you already build the optimistic
  object (`optimisticTodo`), just don't discard it with a refetch afterward.
- Keep `fetchAll()` for: initial mount, and explicit "something external
  might have changed" cases (e.g. a manual refresh button), not after
  actions you already know the result of.

---

## 2. No MongoDB indexes anywhere

**Where:** `src/lib/db.ts` — every query (`getRecentTodos`, `getHistoryTodos`,
`getWeeklyGoals`, `recalcGoalCompletion`, `getPomodoroSessionsForGoal`,
`getRecentPomodoroSessions`, the aggregation in `getDashboardData`).

**Problem:** Every single query filters on `userId`, several also range-filter
on `createdAt`/`startedAt`. There is no `createIndex` call anywhere in the
codebase (confirmed via grep). Mongo is doing a full collection scan per
query. Fine at demo scale, gets linearly worse as todos/sessions grow per
user and catastrophic once you have many users.

**How to fix:**
- Add indexes once, at startup (e.g. a one-time setup script, or lazily in
  `src/lib/mongodb.ts` right after `clientPromise` resolves — call
  `createIndex` with `{ background: true }`; Mongo no-ops if the index
  already exists, so it's safe to run on every boot).
- Indexes to add, matched to actual query shapes in `db.ts`:
  - `todos`: compound `{ userId: 1, createdAt: 1 }` (covers `getRecentTodos`/
    `getHistoryTodos` which sort by `createdAt`), plus `{ userId: 1, weeklyGoalId: 1 }`
    (covers `recalcGoalCompletion`'s filter).
  - `weekly_goals`: `{ userId: 1, startDate: -1 }`.
  - `pomodoro_sessions`: `{ userId: 1, startedAt: -1 }` (covers
    `getRecentPomodoroSessions`), plus `{ userId: 1, weeklyGoalId: 1, type: 1 }`
    (covers `getPomodoroSessionsForGoal` and the aggregation's `$match`).
  - `users`: `{ email: 1 }` unique (auth.ts does `findOne({ email })` on
    every login/signup/forgot-password — also currently has no uniqueness
    guarantee at the DB level, which is a correctness issue, not just speed).
- Verify with `db.collection.explain()` or Mongo's `.explain("executionStats")`
  that `totalDocsExamined` drops to match `nReturned` after adding the index.

---

## 3. N+1 query loop in PomodoroTimer

**Where:** `src/app/components/PomodoroTimer.tsx`, lines 252–266.

```js
useEffect(() => {
  if (goals.length === 0) return;
  Promise.all(goals.map(async (g) => {
    const mins = await getGoalWorkedMinutes(userId, g.id);
    return [g.id, mins];
  })).then(...)
}, [userId, goals, sessions]);
```

**Problem:** This fires one DB call *per goal*, and `getGoalWorkedMinutes`
internally calls `getPomodoroSessionsForGoal`, which queries + sorts the
*entire* matching session set just to sum `durationMinutes` in JS. The
server already computes this exact data in one aggregation inside
`getDashboardData` (`goalWorkedMinutes` field — see `src/lib/db.ts` line 374).
`PomodoroTimer` just never receives it. On top of the per-goal N+1, this
effect re-runs every time `sessions` changes (i.e., after every pomodoro
completes), so it's not even a one-time cost.

**How to fix:**
- `PomodoroTimer` is rendered from `src/app/(dashboard)/pomodoro/page.tsx`
  (line 22) which has access to `goalWorkedMinutes` via `useDashboard()`.
  Pass it down as a prop instead of having `PomodoroTimer` re-derive it.
- Delete the `useEffect`/`getGoalWorkedMinutes` loop and the `goalMinutes`
  state entirely once the prop is wired through. Use the passed-in map
  directly where `goalMinutes[goal.id]` is read (line 857).
- If you want it to update live as sessions complete without waiting for a
  full `fetchAll`, that's a good follow-up exercise: update the relevant
  entry in `goalWorkedMinutes` optimistically in `dashboard-provider.tsx`
  when a session ends, rather than re-fetching.

---

## 4. Redundant re-fetch inside `handleTimerEnd`

**Where:** `src/app/components/PomodoroTimer.tsx`, line 281.

```js
await endPomodoroSession(userId, currentPs.sessionId, interrupted);
const updated = await getRecentPomodoroSessions(userId);
setSessions(updated);
```

**Problem:** To update a "recent sessions" list capped at 10 items (line 816,
`sessions.slice(0, 10)`), it refetches the whole 7-day session window from
the DB, when you already have every field needed to construct the finished
session object locally.

**How to fix:** Have `endPomodoroSession` (in `src/lib/db.ts`) return the
updated session document (it already fetches `row` and computes
`durationMinutes` — just return the merged object instead of `void`). Then
in `handleTimerEnd`, prepend that session to local `sessions` state instead
of refetching.

---

## 5. Unstable callback identities defeat `React.memo`

**Where:** `src/app/(dashboard)/dashboard-provider.tsx` — `moveTodo` (dep
array includes `todos`, line 164), `removeTodo` (dep array includes `todos`,
line 181), `removeGoal` (dep array includes `goals`, line 197).

**Problem:** These `useCallback`s depend on the full `todos`/`goals` array
only to take a snapshot for optimistic-update rollback
(`const originalTodos = [...todos]`). But `todos`/`goals` change on basically
every render cycle of this provider, so `moveTodo`/`removeTodo`/`removeGoal`
get new function identities constantly. Those functions are passed as
`onToggleComplete`/`onDelete`/`onEdit` props into `React.memo`-wrapped
`TaskCard`/`TaskColumn` (`src/app/(dashboard)/page.tsx` lines 268, 330) and
`GoalCard` (`src/app/(dashboard)/goals/page.tsx` line 260) — so the memo
does nothing; those lists fully re-render on unrelated state changes.

**How to fix:** Don't depend on the state value for a rollback snapshot —
read current state via the *updater function* form of `setState`, or use a
ref that always tracks the latest `todos`/`goals`. E.g.:
```js
const removeTodo = useCallback(async (id: string) => {
  let originalTodos: Todo[] = [];
  setTodos(prev => {
    originalTodos = prev;
    return prev.filter(t => t.id !== id);
  });
  ...
}, [userId]); // no `todos` dependency needed anymore
```
This makes the callback identity stable across renders (deps become just
`userId`), which lets the `React.memo` on the card components actually work.
(This pairs naturally with fix #1 — once you're not calling `fetchAll()`
after every action, `todos` churns even less.)

---

## 6. Double goal-recompute per toggle/delete

**Where:** `dashboard-provider.tsx` `moveTodo`/`removeTodo` call
`recalcGoalCompletion(userId, todo.weeklyGoalId)` and then `fetchAll()`
right after.

**Problem:** `recalcGoalCompletion` (src/lib/db.ts line 242) does its own
full query + update to recompute one goal's percentage. Then `fetchAll()`
re-fetches all goals again to get that same updated percentage onto the
client. Two round trips to surface one number.

**How to fix:** Once #1 is done (no more blanket `fetchAll()`), this mostly
resolves itself — see the suggestion in #1 about having the server action
return the new percentage, or computing it client-side from the todos you
already have locally (count completed/total for that `weeklyGoalId` in the
`todos` array you already hold in state).

---

## 7. Dead code

**Where:** `src/lib/db.ts` line 132, `getAllTodos`.

**Problem:** Exported, never imported/called anywhere in the codebase
(confirmed via grep). Not a perf issue by itself, but it's a stale
leftover from before `recalcGoalCompletion` switched to querying
`todos` directly by `weeklyGoalId` — worth deleting so it doesn't get
accidentally reached for and used as a "load everything" footgun.

---

## Suggested order to tackle these

1. **#1** (stop refetching after mutations) — biggest perceived + actual
   perf win, touches the most files, and makes #5 and #6 much smaller
   problems automatically.
2. **#2** (indexes) — cheap, mechanical, protects you as data grows.
3. **#3 / #4** (PomodoroTimer N+1 + redundant refetch) — self-contained,
   good isolated exercise.
4. **#5** (stable callbacks) — do after #1 so there's less churn to verify
   against.
5. **#6** — likely falls out of #1's rework.
6. **#7** — a 2-line deletion, do whenever.

For each fix, a good way to confirm it worked: open the Network tab (or add
a `console.count`/timestamp log in the relevant `db.ts` function) before and
after, and check that a single checkbox click now triggers one request
instead of five.
