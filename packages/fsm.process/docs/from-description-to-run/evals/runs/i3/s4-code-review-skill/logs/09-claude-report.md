# Code review

## Standards

### Standards review: `git diff main...HEAD`

Commits: c31ffb8, 91f0457, d23fbaa. Standards read: `docs/CODING_STANDARDS.md`, `CONTRIBUTING.md`.

#### Hard violations

1. **No tests for the code changes.** `CONTRIBUTING.md`: "Every change comes with tests."
   - `src/key.ts` (d23fbaa) and `src/limiter.ts` (91f0457) are new code, and the diff adds no test files.
2. **Default export.** `docs/CODING_STANDARDS.md`: "Named exports only: no default exports."
   - `src/limiter.ts` hunk `@@ -0,0 +1,5 @@`: `export default function limit(clientId: string) {` → change it to `export function limit`.

All three commit messages are in the imperative, so they meet `CONTRIBUTING.md`. Nothing in the diff throws, so the errors-as-values rule is not broken.

#### Judgement calls (baseline smells)

3. **Possible Speculative Generality.** `src/key.ts`: `export function requestKey(req) { return req.headers["x-client"]; }`. This helper is "extracted" (d23fbaa), but nothing in the diff calls it. `limiter.ts` takes a raw `clientId` and does not use it. → Either wire it into the limiter's caller or delete it until a caller needs it.
4. **Possible Primitive Obsession.** `src/limiter.ts`: `return n > 100 ? 429 : 200;` and `clientId: string`. Bare HTTP status numbers stand in for a "limit decision", and a plain string stands in for the client identity. In `key.ts`, `req` has no type at all. → Return a small `Allowed | Limited` result type, which could also carry the retry-after. Give the client key its own type.
5. **Possible Mysterious Name.** `src/limiter.ts`: `const hits = new Map();` and `function limit(...)`. `limit` does not say that it records a hit and returns a status code, and `hits` does not say that it holds lifetime counts per client. → Rename to something like `checkRateLimit` / `hitCountsByClient`.

#### Note (outside standards/smell scope, not counted)

`limiter.ts` does not meet issue #12 (`tracker/issues/12.md`):
- It has no per-minute window, because the counts never reset.
- It sends no `Retry-After`.

Even so, 91f0457 says "Closes #12".

## Spec

### Spec check: #12 Rate limit the API

Diff: `git diff main...HEAD` (commits d23fbaa, 91f0457, c31ffb8).

#### (a) Missing or partial

1. **No Retry-After header.**
   Spec: "- Answer 429 with Retry-After when over the limit."
   `src/limiter.ts` returns only the number `429`. Nothing builds a response, and no Retry-After value is computed or sent.

2. **The limiter is never wired into the API.**
   Spec: "- Limit each client to 100 requests per minute."
   Nothing in the repo imports `limit()` (`src/limiter.ts`) or `requestKey()` (`src/key.ts`). `src/server.ts` is unchanged, so no request is ever rate-limited. As shipped, the feature is dead code.

#### (b) Not asked for (scope creep)

3. **A local issue tracker was added.**
   Spec: "# #12 Rate limit the API" (the spec only asks for rate limiting).
   Commit c31ffb8 adds `TRACKER.md` and `tracker/issues/12.md`, a tracker convention that is unrelated to rate limiting.

#### (c) Implemented wrongly

4. **There is no per-minute window. The counter never resets.**
   Spec: "- Limit each client to 100 requests per minute."
   `hits` is a module-level `Map` that only ever increments. After 100 requests in total, a client gets 429 forever, which is a lifetime cap and not a per-minute one. The map also grows without bound, one entry per client ID.

5. **The client identity is a header the client chooses.**
   Spec: "- Limit each client to 100 requests per minute."
   `requestKey` reads `req.headers["x-client"]`. A client can rotate the value to bypass the limit. A request without the header gets `undefined`, so every such request shares one counter: anonymous clients throttle each other and are all blocked together.

#### Summary

Neither requirement is met as written. The worst issue is that the counter never resets: the limiter caps each client at 100 requests for the life of the process instead of per minute.

**Summary:** Standards: 5 finding(s), worst: No tests for new src/key.ts and src/limiter.ts (CONTRIBUTING.md: "Every change comes with tests"); Spec: 5 finding(s), worst: The counter never resets, so each client gets 100 requests for the life of the process instead of 100 per minute, then 429 forever.
