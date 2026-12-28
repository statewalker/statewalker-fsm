# Verification: `max-stale` bypasses the shared-cache `Set-Cookie` restriction

**Verdict: TRUE POSITIVE.** All six gates pass. In a shared cache, a client sending `Cache-Control: max-stale` is served a stored response that the library refuses to reuse without that header, including another user's `Set-Cookie`. It depends on the origin's headers and on the host keeping an entry whose TTL is 0 (see Conditions).

Code: `repo/index.js`, version 4.2.0, commit `f01112e`, not modified. Route: standard verification, no escalation. All line numbers are for `repo/index.js`.

## Root cause

1. `maxAge()` returns 0 for a shared-cache response with `Set-Cookie` and neither `public` nor `immutable` (606-612). The comment at 604-605 says sharing these needs explicit opt-in.
2. `stale()` is `maxAge() <= age()` (678-680), so this restriction looks like ordinary expiry.
3. `evaluateRequest()` honours `max-stale` for any stale entry (425-433). A bare `max-stale` passes unconditionally; `max-stale=N` passes when `N > age()`. Nothing asks why `maxAge()` was 0.
4. `responseHeaders()` (539-557) copies `set-cookie`, which is not a hop-by-hop header (72-82).

The finding's "security-zeroed entries" are these `return 0` paths. The code has no separate flag or state for them.

## Evidence

Scripts run with Node v22.24.0 against the unmodified library: `notes/poc/analysis_poc.js`, `ttl.js`, `verdict_check.js`. A victim's response is used to build a policy, then a request without credentials is evaluated.

| Stored response (shared cache) | `storable()` | No `max-stale` | With `max-stale` |
|---|---|---|---|
| Cookie, `max-age=600` | true | miss | **hit, cookie returned** |
| Cookie, no `Cache-Control` | true | miss | **hit, cookie returned** |
| Cookie, `s-maxage=600` | true | miss | **hit, cookie returned** |
| Cookie, `no-cache` | true | miss | **hit, cookie returned** |
| Cookie, `Vary: Cookie`, victim sent no cookie | true | not run | **hit, cookie returned** |
| Cookie, `Vary: Cookie`, victim sent a cookie | true | not run | miss |
| Cookie, `must-revalidate` | true | miss | miss |
| Cookie, `Vary: *` | true | miss | miss |

The policy still answers a hit after `toObject()` / `fromObject()`.

The trigger:

```js
const policy = new CachePolicy(victimReq, {status: 200, headers: {'set-cookie': 'sid=V'}});
const attacker = {url: '/login', method: 'GET', headers: {host: 'a', 'cache-control': 'max-stale'}};
policy.evaluateRequest(attacker).response.headers['set-cookie']; // 'sid=V'
```

## Conditions

- The cache is shared. This is the default (194).
- The origin sends `Set-Cookie` on a storable response without `public`, `immutable`, `private`, `no-store`, `must-revalidate`, or a `Vary` that the attacker fails to match. `Vary: Cookie` does **not** protect a first-login response where the victim sent no cookie.
- The host keeps the entry and looks it up for another client. For a plain cookie response `timeToLive()` is 0, and the README passes that to the store as its TTL. A store that drops such entries is not exposed. One that keeps them is, as is any entry with a positive TTL, for example from `stale-if-error`. No real cache store was tested.
- The host serves what the library approves, as in the README examples.

With `public` or `immutable` the cookie is shared by the origin's opt-in; that is not this bug.

## Related behaviour from the same cause

- With `stale-while-revalidate`, `evaluateRequest()` returns the cookie **with no `max-stale` at all** (435-437), flagged for background revalidation. The finding does not mention this route.
- `no-cache` and `proxy-revalidate` responses are also served on `max-stale`.
- `private`, `no-store` and authenticated responses are served too, but only if the host stored them although `storable()` was false. The verdict does not rely on these.

## Devil's advocate

**Against the vulnerability**

1. *Does it only look dangerous?* No. The hit and the returned cookie were observed, and the same entry misses without `max-stale`.
2. *Is attacker control over trusted data assumed?* No. The attacker controls only their own request. Origin headers and host code are treated as trusted.
3. *Is the condition proven?* Yes. `maxAge() = 0` and `age() >= 0` (for a non-negative `Age`) make `stale()` true, and `true === max-stale` makes line 429 true.
4. *Is this only defence in depth?* This is the strongest objection. An origin can protect itself with `private` or `no-store`, and as I recall RFC 9111 (not checked, work was offline), `Set-Cookie` alone does not forbid caching. But for a storable response without those directives, lines 606-612 are the only thing in the library stopping cross-user reuse. The library chose that protection, tests it (`test/responsetest.js`, "don't share cookies"), and a request header removes it. It is a primary control here.
5. *Is it hallucinated?* No. It reproduces in executed code.

**For the vulnerability**

6. *Is it dismissed because the exploit seems unlikely?* The exploit is one request header. The limits are the response headers and the host's storage, listed above.
7. *Are mitigations invented?* The source was re-read. The only blockers on this path are `must-revalidate` (398-400), request matching including `Vary` (402, 450-500), and the attacker's own `no-cache`, `max-age` and `min-fresh` (411-421). The hit path does not call `storable()` except through `maxAge()`, and never rechecks `set-cookie`.

No question left uncertainty that changes the verdict.

## False positive checklist

| Item | Result |
|---|---|
| 1. Full validation chain | Traced from 394 to 557; no check stops the plain cookie case |
| 1a. Conditional logic | `must-revalidate` and request matching can block; neither is implied by the cookie case |
| 2. Defensive programming | 606-612 is a real guard, but it only sets a number that `max-stale` then overrides |
| 3. Confirmed data path | Request `cache-control` → 409 → 428-432 → `responseHeaders()`; executed |
| 4. Data source | Trigger is remote request input; leaked data is another user's response |
| 5. Bounds logic | No check bounds `max-stale`; see gate 5 |
| 6. TOCTOU | Not applicable: not claimed, synchronous code |
| 7. API contract | `satisfiesWithoutRevalidation` returning true is documented as permission to reuse |
| 8. Internal storage vs input | The stored entry is trusted; the attacker need not alter it |
| 9. Pattern recognition | Confirmed by execution with control cases |
| 10. Concurrency | Not applicable: two sequential requests suffice |
| 11. Real impact | Session cookie disclosure |
| 12. Defence in depth | Primary control for this case (question 4) |
| 13. Applied rigorously | All items above applied to this one finding |

## Gates

| Gate | Result | Evidence |
|---|---|---|
| 1. Process | **Pass** | Data flow, exploitability, impact, PoC, devil's advocate and checklist are documented here and in `notes/` |
| 2. Reachability | **Pass** | An unauthenticated client sets the header; public API; PoC confirms. Needs the conditions above |
| 3. Real impact | **Pass** | Another user's `Set-Cookie` is disclosed, along with the other cached end-to-end headers; a host following the README also serves the stored body. A live session cookie allows account takeover |
| 4. PoC validation | **Pass** | Executed PoC shows attacker input, trigger and leaked value, with controls. It calls the library directly, not through an HTTP server |
| 5. Math bounds | **Pass** | `maxAge() = 0 <= age()` ⇒ stale; bare `max-stale` ⇒ 429 true; numeric `N > age()` ⇒ true, with no upper limit on N |
| 6. Environment | **Pass** | A logic decision in JavaScript; no runtime protection applies |

## Note for a fix (not applied)

Separate "must not be reused" from "expired" before honouring `max-stale` or `stale-while-revalidate`. Ordinary expired responses should still be servable under `max-stale`.
