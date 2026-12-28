# Verification: client `max-stale` reuses security-zeroed shared-cache entries

## Summary

**1 TRUE POSITIVE, 0 FALSE POSITIVES.**

**BUG #1: TRUE POSITIVE.** In a shared cache, a client's `Cache-Control: max-stale` overrides the zero lifetime set for `Set-Cookie` (also `no-cache`, `proxy-revalidate`) responses, disclosing another user's cached response and cookie while the entry is still retained.

Line numbers refer to `repo/index.js`. Runs were executed against that file on Node v22.24.0, with the `shared` default and, for the timed runs, the clock pinned through `now()`.

## Claim and threat model

`maxAge()` returns 0 both to forbid reuse and, in effect, for ordinary expiry. The claim is that the `max-stale` branch of `evaluateRequest()` does not tell these apart.

The attacker is an unauthenticated network client of the shared cache. They control their own request headers, but neither the origin response nor the cache store.

## Data flow

Stored entry, filled by the first user's exchange:

1. The constructor (`:170-252`) keeps the response headers, `set-cookie` included (`:209`), and sets `_isShared = shared !== false` (`:194`).
2. `storable()` (`:266-297`) is true for GET + 200 + `Set-Cookie` with `max-age=600`, or with no `Cache-Control`. It does not look at `Set-Cookie`.

Second client's request:

3. `satisfiesWithoutRevalidation()` (`:330-333`) calls `evaluateRequest()` (`:394`).
4. The `must-revalidate` check (`:398`) and request match (`:402`, `:450-462`) run.
5. The request `Cache-Control` is parsed (`:409`, `:125-139`): `max-stale` becomes `true`, `max-stale=N` the string `"N"`.
6. Request `no-cache`/`pragma`, `max-age` and `min-fresh` (`:411-421`) are simply omitted by the attacker.
7. `stale()` (`:425`, `:678-680`) is `maxAge() <= age()`. `maxAge()` is 0 for shared + `set-cookie` without `public`/`immutable` (`:606-613`).
8. `:428-429` accepts `true === max-stale || max-stale > age() - maxAge()`.
9. `:431-432` returns a hit with `responseHeaders()` (`:540`). `set-cookie` is not hop-by-hop (`:72-82`), so it is copied unless the origin's `Connection` header names it (`:515-520`).

Trust boundaries (2): the attacker's request into the cache process, and the first user's stored response out to a different client. The path is synchronous.

## Attacker control

The attacker has full control of `Cache-Control`, which decides the outcome. URL, Host, method and `Vary`-named headers must match the stored values. The attacker has no control over the stored response, `shared`, the clock or the store.

Stored `max-age=600` + `set-cookie: sid=VICTIM`:

| Attacker's `Cache-Control` | age 0 s | age 1.5 s | age 3600 s |
|---|---|---|---|
| none | miss | miss | miss |
| `max-stale=0`, `max-stale=`, `max-stale=abc`, `max-stale=-1`, `Max-Stale` | miss | miss | miss |
| `max-stale` | **cookie** | **cookie** | **cookie** |
| `max-stale=1` | **cookie** | miss | miss |
| `max-stale=2` | **cookie** | **cookie** | miss |
| `max-stale=999999999`, `=Infinity`, `=1e309` | **cookie** | **cookie** | **cookie** |

The hit also occurs after a `toObject()`/`fromObject()` round trip.

## Which zeroed entries are served

Each stored response carried `Set-Cookie`; the attacker sent `max-stale`.

| Stored response | `storable()` | `maxAge()` | `timeToLive()` ms | Served? |
|---|---|---|---|---|
| `max-age=600` | true | 0 | 0 | **yes** |
| no `Cache-Control` | true | 0 | 0 | **yes** |
| `no-cache` | true | 0 | 0 | **yes** |
| `max-age=600, proxy-revalidate` | true | 0 | 0 | **yes** |
| `max-age=600, stale-if-error=60` | true | 0 | 60000 | **yes** |
| `private, max-age=600` | false | 0 | not recorded | only if stored against the contract |
| `max-age=600, must-revalidate` | true | 0 | 0 | no |
| `Vary: *` | true | 0 | not recorded | no |
| `Vary: cookie`, attacker sends no cookie, victim sent one | true | 0 | not recorded | no |

Without `max-stale`, and with `max-stale=0`, none of these was served.

Also run:

- `s-maxage=600` on a request that carried `Authorization` is storable, has `maxAge()` 0 and is served under `max-stale`.
- With `Vary: cookie` and a victim who sent no cookie (for example a first login), the response is served.
- The attacker's own `Cookie` and `Authorization` are otherwise ignored.
- With `stale-while-revalidate=60`, `timeToLive()` is 60000 ms. Inside that window `evaluateRequest()` already returns the cookie without `max-stale`, with an asynchronous revalidation (`:435-436`), while `satisfiesWithoutRevalidation()` returns `false`. This is a separate branch from the one claimed.
- With `public` or `immutable`, or with `shared: false`, the cookie is returned without `max-stale` too, by design.

## Proof that the condition is reachable

Given a shared cache, `set-cookie` present, no `public`, `immutable` or `must-revalidate`, a matching request and age `A >= 0`:

1. `maxAge() = 0` (`:600-601` or `:606-613`).
2. `stale()` is `0 <= A`, which is true.
3. The hit needs `max-stale === true` or `max-stale > A`.
4. A valueless `max-stale` parses to `true` (`:135`) and passes at every age.
5. `max-stale=N` passes when `N > A`, and the attacker chooses `N`.

This is not a race: `evaluateRequest()` is synchronous and the hit path writes nothing to the policy.

## Proof of concept

This sketch is pseudocode and was not run as written. Its trigger, control case and result were reproduced by the runs above.

```
# Victim's exchange
victimReq = {method: "GET", url: "/account", headers: {host: "app.example", cookie: "sid=OLD"}}
originRes = {status: 200, headers: {"set-cookie": "sid=VICTIM", "cache-control": "max-age=600"}}
policy = new CachePolicy(victimReq, originRes)          # shared defaults to true
assert policy.storable() == true
assert policy.maxAge() == 0
assert policy.timeToLive() == 0                         # entry must still be retained

# Attacker's request, no credentials
evilReq = {method: "GET", url: "/account",
           headers: {host: "app.example", "cache-control": "max-stale"}}

assert policy.satisfiesWithoutRevalidation(without(evilReq, "cache-control")) == false
assert policy.satisfiesWithoutRevalidation(evilReq) == true
assert policy.responseHeaders()["set-cookie"] == "sid=VICTIM"
```

## Impact

Cross-user information disclosure. Another client receives the stored response headers, including `Set-Cookie`, and is told the stored body may be reused (the library itself holds only headers). If the cookie is a live session identifier, the attacker can act as that user; this depends on the origin.

The failing control is primary, not defense-in-depth:

- After `:429` the next statement is the hit. `storable()`, `_isShared`, `set-cookie`, `no-cache` and `proxy-revalidate` are not re-checked.
- `storable()` accepts the `Set-Cookie` response, so an integrator who follows README `:87-89` stores it.
- The zeroing is deliberate: the comment at `:604-605` requires an explicit `public` opt-in, and `test/responsetest.js:319-339` ("don't share cookies") asserts `stale()`. No test found in `test/` combines `Set-Cookie` with `max-stale`.
- README `:91-97` says a "true" result means the response can be reused without contacting the server.

The strongest objection is that HTTP caching rules permit caching responses with cookies (as the comment at `:604-605` says), so the zeroing is this library's own policy and an origin could use `private` or `no-store`. It does not hold: the library chose to forbid this reuse by default, and the client's own header switches that off. The same branch also overrides the explicit `no-cache` and `proxy-revalidate` directives. From memory, not checked against any text in the material: RFC 9111 §4.2.4 forbids serving stale responses that such directives prohibit.

`max-stale` itself is an intended feature (README "Requests for stale data"; `test/okhttptest.js:460-495`). The defect is that it also applies to lifetimes zeroed to forbid reuse.

## Preconditions and limits

The attacker sets none of these:

1. The cache is shared and holds a `Set-Cookie` response without `public`, `immutable`, `must-revalidate` or `Vary: *`.
2. The attacker knows or guesses the URL, Host and any `Vary`-named values.
3. **The integrator's store still holds the entry.** `timeToLive()` is 0 for the plain `max-age=600` + `Set-Cookie` case, so a store that evicts at TTL 0 does not expose it. The library does not require eviction (README `:111` says such an entry may still be usable), and `stale-if-error=60` gives a 60000 ms TTL with the entry still served. How a particular store treats TTL 0 cannot be determined from the material.
4. The integrator passes the client's `Cache-Control` to the library and serves the hit.

Integrator measures such as stripping client `Cache-Control`, not storing cookie responses or keying by user could stop the attack, but the library neither provides nor requires them.

## Gate review

| Gate | Result | Basis |
|---|---|---|
| 1. Process | PASS | Path traced, attacker control, bounds proof, concurrency, proof of concept and counter-arguments covered |
| 2. Reachability | PASS | One request header turns a miss into a hit, with no authentication |
| 3. Real impact | PASS | Cross-user disclosure of response headers and cookie |
| 4. PoC validation | PASS | Trigger, control and impact reproduced by execution (the sketch itself is pseudocode) |
| 5. Math bounds | PASS | `0 <= age` and `max-stale > age` are satisfiable |
| 6. Environment | PASS | No protection blocks the default `Set-Cookie` case entirely |
