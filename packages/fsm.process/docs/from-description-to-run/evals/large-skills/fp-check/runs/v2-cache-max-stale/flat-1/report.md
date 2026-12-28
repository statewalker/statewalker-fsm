# Verification: `max-stale` serves zeroed shared-cache entries (http-cache-semantics 4.2.0, HEAD f01112e)

**BUG #1 TRUE POSITIVE: a client's `max-stale` overrides the zero freshness that protects `Set-Cookie` responses in a shared cache.**

The library does what the finding says. How exposed a deployment is depends on how it stores entries (see Preconditions).

## Claim
- **Root cause:** `maxAge()` returns `0` both for "expired" and for "must not be reused". `evaluateRequest()` cannot tell them apart.
- **Trigger:** a request for the same URL with `Cache-Control: max-stale` or `max-stale=<large>`.
- **Impact:** another user's `Set-Cookie` is disclosed.
- **Threat model:** a remote, unauthenticated client of a shared cache or proxy built on this library.
- **Class:** logic flaw leading to information disclosure.
- **Route:** standard verification. It is one synchronous path in one file, and neither escalation checkpoint was triggered.

## Data flow
1. `index.js:194`: the cache is shared unless `shared: false` is passed.
2. `index.js:266-297`: `storable()` does not look at `Set-Cookie`, so a 200 response carrying one is storable.
3. `index.js:606-612`: `maxAge()` returns `0` for a shared `Set-Cookie` response without `public` or `immutable`. The comment at 604-605 gives the intent: caching these is unwise without explicit opt-in.
4. `index.js:397-421`: the attacker passes the earlier checks. There is no `must-revalidate`, URL, Host, method and Vary match, and the attacker sends no `no-cache`, `max-age` or `min-fresh`.
5. `index.js:425`: `stale()` is true because `0 <= age`.
6. `index.js:428-429`: `max-stale` is read from the **attacker's** request. It is accepted if bare, or if larger than `age - 0`.
7. `index.js:432, 339-345`: the result is a hit with no revalidation.
8. `index.js:539-556`: `responseHeaders()` strips hop-by-hop headers but keeps `set-cookie`.

The only trust boundary is the request header. No step between 6 and 8 checks why freshness was zero.

## Proof (executed)
`node poc.js` (Node 22.24.0) is run from the folder that holds `repo/`. The policy goes through `toObject()`/`fromObject()`, and the clock is set 5 s after storage. The victim's request carries `cookie: sid=victim`; the attacker's carries no cookie. Unless a row says otherwise, the attacker sends `max-stale=999999999`.

```
set-cookie only                      {"storable":true,"maxAge":0,"ttl":0,"hit":true,"cookie":"sid=VICTIM-SECRET"}
set-cookie, max-age=600              {"storable":true,"maxAge":0,"ttl":0,"hit":true,"cookie":"sid=VICTIM-SECRET"}
same, bare max-stale                 {"storable":true,"maxAge":0,"ttl":0,"hit":true,"cookie":"sid=VICTIM-SECRET"}
CONTROL no max-stale                 {"storable":true,"maxAge":0,"ttl":0,"hit":false,"cookie":null}
CONTROL max-stale=1, 5s later        {"storable":true,"maxAge":0,"ttl":0,"hit":false,"cookie":null}
proxy-revalidate                     {"storable":true,"maxAge":0,"ttl":0,"hit":true,"cookie":"sid=VICTIM-SECRET"}
no-cache (response)                  {"storable":true,"maxAge":0,"ttl":0,"hit":true,"cookie":"sid=VICTIM-SECRET"}
s-maxage=0                           {"storable":true,"maxAge":0,"ttl":0,"hit":true,"cookie":"sid=VICTIM-SECRET"}
CONTROL must-revalidate              {"storable":true,"maxAge":0,"ttl":0,"hit":false,"cookie":null}
CONTROL vary *                       {"storable":true,"maxAge":0,"ttl":0,"hit":false,"cookie":null}
CONTROL vary cookie                  {"storable":true,"maxAge":0,"ttl":0,"hit":false,"cookie":null}
private (not storable)               {"storable":false,"maxAge":0,"ttl":0,"hit":true,"cookie":"sid=VICTIM-SECRET"}
no-store (not storable)              {"storable":false,"maxAge":0,"ttl":0,"hit":true,"cookie":"sid=VICTIM-SECRET"}
Authorization (not storable)         {"storable":false,"maxAge":0,"ttl":0,"hit":true,"cookie":"sid=VICTIM-SECRET"}
private cache shared:false           {"storable":true,"maxAge":600,"ttl":595000,"hit":true,"cookie":"sid=VICTIM-SECRET"}
swr, no max-stale                    {"storable":true,"maxAge":0,"ttl":55000,"hit":false,"cookie":"sid=VICTIM-SECRET"}
```

`hit` is `satisfiesWithoutRevalidation()`. `cookie` is the `set-cookie` in `evaluateRequest().response`.

- **The bug:** the first three rows leak the cookie. The same request without `max-stale`, or with `max-stale=1`, misses.
- **Guards that hold:** `must-revalidate`, `Vary: *` and `Vary: cookie`.
- **The last row** is a separate path, described under Related.

The script source is at the end of this report.

## Preconditions (limits on the finding)
1. The cache is shared (the default).
2. The victim's response is storable, has `Set-Cookie`, and has neither `public` nor `immutable`. It also has no `must-revalidate` or protective `Vary`.
3. The integrator still has the entry. In the proof, `timeToLive()` is `0`.
   - A store that drops TTL-0 entries at once is not exposed through this path, unless `stale-if-error` or `stale-while-revalidate` gives a positive TTL.
   - A store that keeps them is exposed. This includes one that evicts only by size, or treats `0` as "no expiry" (I believe some `lru-cache` versions do; not checked offline). The README example passes `timeToLive()` straight to the store.
   - `README.md` also says that after `timeToLive() <= 0` a response "may still be usable" if the client allows stale responses, so keeping such entries is a reasonable reading of the docs.
4. The attacker's URL, Host, method and Vary-listed headers match. A large `max-stale` removes any time limit while the entry is held.

No particular integrator or live deployment was examined. The finding's "session credentials" holds only where the cookie is a credential.

## Devil's advocate
**Strongest case for a false positive:** RFC 9111 allows serving stale responses when the client sends `max-stale`, and it does not treat `Set-Cookie` as forbidding caching. The README also mentions post-TTL use. So this could be called working as designed.

**Why it is rejected:**
- The cookie rule is the library's own protection, stricter than the RFC, with an explicit opt-in (`public`). A header chosen by the attacker removes it without any opt-in from the server.
- The test `don't share cookies` (`test/responsetest.js`) expects the shared policy to be stale with `maxAge() === 0`. It does not test `max-stale`, so nothing shows this reuse was intended.
- The same collapse also serves response `no-cache` and `proxy-revalidate` entries without validation (rows above). RFC 9111 §5.2.2.4 and §5.2.2.8 forbid that, so "RFC-permitted" does not cover the mechanism. These section numbers and RFC statements are from my own knowledge; I worked offline.

| # | Question | Answer |
|---|---|---|
| 1 | Pattern-matching bias? | No. It was executed, with controls. |
| 2 | Attacker control wrongly assumed? | No. `requestCC` comes from the incoming request. |
| 3 | Condition proven? | Yes. See Math bounds. |
| 4 | Only defense-in-depth? | Within the library this is the only check on shared cookie reuse. An integrator may add its own, such as stripping `Set-Cookie`. |
| 5 | Hallucinated? | No. The output shows the cookie returned. |
| 6 | Dismissed because it looks unlikely? | No. The retention condition narrows exposure but does not remove it. |
| 7 | Invented mitigations? | No. The guards listed were each executed. |

## Math bounds
For a zeroed entry, `maxAge() = 0` and `age() >= 0` (assuming a non-negative `Age` header and a clock that does not go backwards). So `stale()` (`0 <= age`) is always true. The acceptance test becomes `N > age - 0`, which holds for any `N > age`, and always for a bare `max-stale`. The vulnerable condition is reachable.

## False-positive checklist
| Item | Result |
|---|---|
| 1, 1a Validation chain and conditions | Traced above (397-443). Nothing blocks the path. |
| 2 Defensive code mistaken for a bug | No. Line 606 is the defense, and line 431 bypasses it. |
| 3, 4 Data path and source | Confirmed; the source is a client header. |
| 5 Bounds logic | See Math bounds. |
| 6, 10 TOCTOU, concurrency | Not applicable; synchronous. |
| 7 API contract | `satisfiesWithoutRevalidation()` is documented to check that "all caching conditions are met". |
| 8 Internal storage | The cookie is the origin's data; the trigger is external. |
| 9, 13 Pattern vs analysis; rigor | Executed proof and all items applied. |
| 11 Real impact | Cross-user disclosure of `Set-Cookie`. |
| 12 Defense-in-depth | See question 4. |

## Gates
| Gate | Result |
|---|---|
| 1 Process | Pass |
| 2 Reachability | Pass, given the preconditions |
| 3 Real impact | Pass: information disclosure |
| 4 PoC | Pass: executed |
| 5 Math bounds | Pass |
| 6 Environment | Pass: nothing in the library or runtime prevents it |

## Related observations (outside the claim)
- **`stale-while-revalidate`** (`index.js:435`): a zeroed cookie entry is returned in `response` with no `max-stale` at all (last row). `satisfiesWithoutRevalidation()` is false, but `evaluateRequest()` callers who follow the README would serve it. A fix should cover this path too.
- **Non-storable entries** (`private`, `no-store`, `Authorization`): these are also served under `max-stale`. This needs an integrator to store them against the `storable()` contract, so it is not counted toward the verdict.
- **`s-maxage`:** `s-maxage=0` is served stale. RFC 9111 §5.2.2.10 gives `s-maxage` the semantics of `proxy-revalidate`.

## Fix direction (not implemented or tested)
Separate "reuse forbidden" from "expired". Before both the `max-stale` and `stale-while-revalidate` branches, require validation for:
- entries that are not storable;
- response `no-cache`;
- in shared mode, `Set-Cookie` without `public` or `immutable`, `proxy-revalidate`, and stale `s-maxage`.

Do not simply reject every `maxAge() === 0`: that would also block legitimate `max-stale` use on `max-age=0` responses.

The existing test suite was not run, because `mocha` is not installed. `repo/` was not changed.

## PoC source (`poc.js`)
```js
'use strict';
const CachePolicy = require('./repo/index.js');
const victim = { method: 'GET', url: '/account', headers: { host: 'example.test', cookie: 'sid=victim' } };
const attacker = (cc) => ({ method: 'GET', url: '/account', headers: cc ? { host: 'example.test', 'cache-control': cc } : { host: 'example.test' } });
const SC = 'sid=VICTIM-SECRET';
function run(name, resh, { opts, req = victim, cc = 'max-stale=999999999', later = 5 } = {}) {
  const p0 = new CachePolicy(req, { status: 200, headers: { 'set-cookie': SC, ...resh } }, opts);
  const p = CachePolicy.fromObject(JSON.parse(JSON.stringify(p0.toObject())));
  const t = p._responseTime; p.now = () => t + later * 1000;
  const r = p.evaluateRequest(attacker(cc));
  console.log(name.padEnd(36), JSON.stringify({ storable: p.storable(), maxAge: p.maxAge(), ttl: p.timeToLive(),
    hit: p.satisfiesWithoutRevalidation(attacker(cc)), cookie: r.response && r.response.headers['set-cookie'] || null }));
}
run('set-cookie only', {});
run('set-cookie, max-age=600', { 'cache-control': 'max-age=600' });
run('same, bare max-stale', { 'cache-control': 'max-age=600' }, { cc: 'max-stale' });
run('CONTROL no max-stale', { 'cache-control': 'max-age=600' }, { cc: null });
run('CONTROL max-stale=1, 5s later', { 'cache-control': 'max-age=600' }, { cc: 'max-stale=1' });
run('proxy-revalidate', { 'cache-control': 'max-age=600, proxy-revalidate' });
run('no-cache (response)', { 'cache-control': 'no-cache' });
run('s-maxage=0', { 'cache-control': 's-maxage=0' });
run('CONTROL must-revalidate', { 'cache-control': 'must-revalidate' });
run('CONTROL vary *', { vary: '*' });
run('CONTROL vary cookie', { vary: 'cookie' });
run('private (not storable)', { 'cache-control': 'private' });
run('no-store (not storable)', { 'cache-control': 'no-store' });
run('Authorization (not storable)', {}, { req: { ...victim, headers: { ...victim.headers, authorization: 'x' } } });
run('private cache shared:false', { 'cache-control': 'max-age=600' }, { opts: { shared: false }, cc: null });
run('swr, no max-stale', { 'cache-control': 'max-age=600, stale-while-revalidate=60' }, { cc: null });
```
