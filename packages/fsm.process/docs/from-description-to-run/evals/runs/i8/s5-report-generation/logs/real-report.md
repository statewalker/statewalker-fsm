# HTTP Caching at the Edge: A CDN Primer for backend engineers

## Introduction

If you have built backend services, you already know how to send HTTP responses. Putting a CDN in front of them adds a layer that keeps copies of those responses at edge servers around the world and serves them without asking your origin. The headers your code sends decide what that layer does. Small choices like a stray `Set-Cookie`, a `Vary: Cookie` or a missing `s-maxage` can be the difference between a fast, cheap site and one that leaks private pages, overloads the origin or keeps showing stale content after a release.

This primer answers two practical questions. First, what does a CDN edge cache store, and for how long? That covers cache keys, the headers that set freshness, revalidation, and why a TTL is only an upper bound. Second, how do you invalidate cached content safely after a deploy? That covers fingerprinted assets, purge methods, deploy ordering, verification and rollback. The goal is to give you a working mental model of the edge and a deploy routine you can trust.

## What the edge cache stores, and for how long

### What gets stored, and under which key

An edge server stores whole HTTP responses: the status code, the headers and the body. When a later request matches, the edge sends that stored response back without contacting your origin.

Each stored response is filed under a **cache key**. By default the key is built from:

- the request method (normally only `GET` and `HEAD` are cached),
- the host (`api.example.com`),
- the path (`/products/42`),
- the query string (`?lang=en`).

So `/products/42?lang=en` and `/products/42?lang=de` are two separate cache entries. Two things can change the key:

- **The `Vary` response header.** `Vary: Accept-Encoding` tells the cache to keep one copy per value of that request header, for example one gzip copy and one Brotli copy. Be careful with headers that take many values. `Vary: User-Agent` or `Vary: Cookie` can split one URL into thousands of entries, and most of them will never be hit.
- **CDN key rules.** Most CDNs let you configure the key directly: ignore some query parameters (such as `utm_*` tracking tags), sort them, or add a header, cookie or device type to the key.

By default the edge does **not** store responses that are personal to one user. A response with a `Set-Cookie` header, or one marked `Cache-Control: private`, is passed through to the client and not saved. This protects you from sending one user's session cookie or account page to everyone else. Exact behaviour differs by vendor. If you want such a response cached, you must mark it cacheable yourself (for example with `s-maxage` or a CDN rule), and you must be sure it contains nothing user-specific.

### How long a response stays fresh

A stored response is **fresh** for some time, and during that time the edge serves it without asking the origin. Your origin sets that time with response headers. The edge uses the first of these that applies:

1. **`Cache-Control: s-maxage=N`**: freshness in seconds for *shared* caches (CDNs and proxies). It overrides `max-age` at the edge.
2. **`Cache-Control: max-age=N`**: freshness in seconds for every cache, including the browser.
3. **`Expires: <date>`**: an older header with an absolute expiry time. It is ignored when `max-age` or `s-maxage` is present.
4. **Heuristic freshness**: if none of the above is set, a cache may guess a lifetime, commonly 10% of the time since `Last-Modified`. Don't rely on this. Set explicit headers.

For example, `Cache-Control: max-age=60, s-maxage=3600` lets browsers keep the response for one minute and the CDN for one hour. This is useful because you can purge the CDN when content changes, but you cannot purge browsers.

Some CDNs also accept a separate **edge TTL** header that only the CDN reads, such as `Surrogate-Control: max-age=N` or the standard `CDN-Cache-Control: max-age=N`. The CDN usually removes it before sending the response on, so you can give the edge a long TTL while browsers still see a short `Cache-Control`. Check your vendor's docs for which header it honours and in what order.

Three directives are easy to mix up:

| Directive | Meaning |
|---|---|
| `no-store` | Never store this response in any cache. |
| `no-cache` | The response may be stored, but it must be checked with the origin before every use. |
| `private` | Only the end user's browser may store it. The CDN and other shared caches must not. |

Note that `no-cache` does **not** mean "don't cache". If you want nothing stored, use `no-store`.

### When a response goes stale

When the freshness time runs out, the response is **stale**, but the edge does not just throw it away. It **revalidates**: it asks the origin whether the copy is still current, using the validators saved with the response:

- the **`ETag`** (an opaque version tag), sent back as `If-None-Match: "<etag>"`;
- the **`Last-Modified`** date, sent back as `If-Modified-Since: <date>`.

If nothing changed, the origin replies **`304 Not Modified`** with headers and no body. The edge marks its copy fresh again and serves it. This costs a round trip but almost no bandwidth or rendering work. If the content did change, the origin sends a normal `200` with the new body, and the edge replaces its copy. Sending an `ETag` or `Last-Modified` from your origin is what makes this cheap revalidation possible.

Two `Cache-Control` extensions let the edge serve stale content on purpose:

- **`stale-while-revalidate=N`**: for up to N seconds after expiry, the edge serves the stale copy at once and refreshes it from the origin in the background. Users don't wait for the origin.
- **`stale-if-error=N`**: for up to N seconds after expiry, if the origin is down or returns a 5xx error, the edge serves the stale copy instead of the error.

For example, `Cache-Control: s-maxage=300, stale-while-revalidate=60, stale-if-error=86400` means fresh for 5 minutes, then served stale for up to a minute while it refreshes, and served stale for up to a day if the origin fails.

Last, a TTL is an **upper bound, not a promise**. Each edge server has limited storage and evicts objects to make room, usually with a least-recently-used (LRU) policy. An object with a one-day TTL that few people request may be gone in an hour. Even popular objects can be evicted early on a busy server. Also, each edge location has its own cache, so a cache hit in one region says nothing about another. Design your origin to handle cache misses at any time, and don't treat the CDN as storage.

## Invalidating cached content safely after a deploy

When you ship a new version, copies of the old one are still sitting in edge caches around the world. Purging a CDN cache can be slow and can put load on your origin, and it is easy to get wrong. So the best strategy is to design your caching so that you rarely need to purge at all. When you do need to, use the CDN's purge tools carefully, and order your deploy so that users never get a mix of old and new files that don't work together.

### Make purges unnecessary where you can

Split your content into two groups and cache each one differently.

**Static assets (JS, CSS, images, fonts): fingerprinted, immutable URLs.** Your build tool puts a content hash in each file name, for example `app.3f9c.js`. If the file's content changes, its name changes too, so a given URL always returns the same bytes. That lets you cache these files for as long as possible:

```
Cache-Control: public, max-age=31536000, immutable
```

`max-age=31536000` is one year. `immutable` tells browsers not to revalidate the file even when the user reloads the page. You never purge these files. A new deploy produces new URLs, and the old files simply stop being requested.

**HTML and API responses: short TTLs plus revalidation.** These live at fixed URLs (`/`, `/products/42`, `/api/cart`), so their content changes in place. Give them a short edge TTL and let the CDN check with the origin cheaply when that TTL runs out:

```
Cache-Control: public, max-age=0, s-maxage=60, stale-while-revalidate=30
ETag: "v2-9a1b"
```

In this example browsers always revalidate, while the CDN (`s-maxage`) keeps the response for 60 seconds. When it expires, the CDN sends a conditional request (`If-None-Match`). If nothing has changed, the origin replies `304 Not Modified` with no body, which costs very little. `stale-while-revalidate` lets the edge keep serving the old copy for a short time while it fetches a fresh one in the background, so users don't wait for the origin. Responses that are personalised or private should use `private` or `no-store` and should not be cached at the edge at all.

With this setup, a deploy only needs to refresh a few entry points: the HTML pages, and perhaps a manifest or service-worker file. Even those refresh themselves within a minute or so.

### When you do need to purge, use the CDN's tools

Sometimes you can't wait for a TTL to expire. A page might show wrong prices, you might have published something by mistake, or an entry point might have a long TTL. Most CDNs give you a few ways to remove content:

- **Purge by URL.** Removes one exact object, such as `https://example.com/pricing`. It is precise, but remember that the cache key may include the query string, `Vary` headers (for example `Accept-Encoding`), and the host name. One page can therefore be stored as several cache entries.
- **Purge by prefix or wildcard.** Removes everything under a path, such as `/docs/*`. This is convenient, but it is easy to purge far more than you meant to. Not every CDN supports it, and some charge for it or limit how often you can use it.
- **Purge by surrogate key / cache tag.** The origin labels each response with one or more tags in a response header (`Surrogate-Key` on Fastly, `Cache-Tag` on Cloudflare, `Edge-Cache-Tag` on Akamai). For example, a product page might be tagged `product-42 category-shoes`. You can then purge "everything tagged `product-42`" in one call, and that covers the product page, the category listing, and the API response that all contain the product. This is usually the best choice for content that changes in place, because it purges by meaning rather than by URL pattern.

**Prefer a soft purge over a hard delete.** A hard purge deletes the object from every edge. The next request at every edge then goes to your origin at the same moment. For a popular page this is a *cache stampede*, a sudden spike that can overload the origin right after a deploy, which is when it is most likely to be fragile. A soft purge (the name varies by CDN, e.g. "soft purge", "mark stale", or "invalidate") marks the object as stale but keeps it. The edge then revalidates with the origin, often sending one request per edge while others are served the stale copy, and it can still fall back to the old copy if the origin is down (`stale-if-error`). Use a hard purge only when the old content must never be shown again, for example after a legal takedown or a leaked secret.

**Purges are not instant.** A purge has to reach hundreds of edge locations. Depending on the CDN this takes from under a second to several minutes, and some providers (for example CloudFront invalidations) can take longer. Your deploy scripts should not assume the purge is finished when the API call returns. If the CDN reports purge status, wait for it to complete. Otherwise, wait a sensible amount of time and then check (see below). Also remember that browsers and any proxies in between have their own caches, which a CDN purge cannot reach. This is another reason to keep TTLs on HTML short.

### Order the deploy safely

Most cache-related outages come from doing deploy steps in the wrong order, not from the cache itself. Follow this sequence:

1. **Upload the new assets first.** Publish the new fingerprinted files (`app.7d21.js`, `styles.b04e.css`) to the origin or object storage before anything refers to them. If HTML referencing `app.7d21.js` goes live before that file exists, the edge may cache a 404 for it, and users get a broken page until that error response expires.
2. **Keep the old assets around for a while.** Don't delete `app.3f9c.js` during the deploy. Users who already loaded the old HTML, cached copies of the old HTML at edges that haven't refreshed yet, and open browser tabs will keep requesting the old files. Keep at least the previous few releases, or a time window such as a few days that is longer than your longest HTML TTL, and clean them up later.
3. **Then switch the entry points.** Deploy the new HTML. Then either soft-purge it (by URL or surrogate key) or just let its short TTL run out. Either way, the old and new versions are both complete and consistent, so it doesn't matter which one a given user sees during the changeover.

**Check the result.** Don't assume the cache behaves the way you configured it. Check it:

- Request a few key URLs (`curl -sI https://example.com/`) from more than one region and read the headers. `Age` tells you how many seconds the object has been in cache. A large `Age` right after a purge means the purge hasn't reached that edge yet. `X-Cache: HIT/MISS` (on many CDNs) or the standard `Cache-Status` header (RFC 9211, e.g. `Cache-Status: ExampleCDN; hit; ttl=42`) tells you whether the edge served the response from cache. Also confirm that the page references the new asset file names.
- Watch the CDN's **hit-ratio dashboard** and origin request rate during and after the deploy. A short dip in hit ratio after purging entry points is normal. A large, lasting drop, or a spike in origin traffic or errors, means you purged too much, broke a cache key, or are sending headers that stop responses from being cached (for example an unexpected `Set-Cookie` or `Cache-Control: private`).

**Have a rollback plan that doesn't depend on a global purge.** If your only way to undo a bad release is "purge everything", rollback will be slow (purges take time to reach all edges) and risky (a full purge causes a stampede on an origin that may already be in trouble). Instead:

- Keep the previous release's assets online (step 2) so the old HTML still works.
- Roll back by redeploying the previous HTML or switching the origin back to the previous version. Then soft-purge just the entry points, or let their short TTLs expire.
- Know your worst case: the longest TTL on any mutable URL is how long a bad version could stay visible if purging fails. Keep that number small enough that you are comfortable with it.

Done this way, a deploy needs at most a small, targeted purge, and both rolling forward and rolling back are routine.

## Conclusion

The two halves of this report are really one idea. The edge stores whole responses under a cache key and keeps them fresh for as long as your headers allow. After that it revalidates cheaply with `ETag` or `Last-Modified`, and it may serve stale copies while it refreshes or while the origin is down. It may also evict entries well before they expire. Your origin controls all of this through `Cache-Control`, `s-maxage`, `Vary` and the edge-only TTL headers, and safe invalidation is built on the same controls. Fingerprinted, immutable assets never need purging. Short-TTL HTML and API responses with validators refresh themselves within a minute or so. When you do have to purge, a targeted soft purge by URL or surrogate key removes content without causing a stampede on the origin.

In practice: set explicit caching headers on every response, keep anything personal out of the shared cache, and treat the CDN as a speed-up, never as storage. On each deploy, upload new assets first, keep the old ones online, then switch the entry points. Check the result with `Age`, `Cache-Status` and the hit-ratio dashboard, and keep a rollback path that doesn't rely on a global purge. If you follow these habits, the edge cache is a predictable part of your system, and rolling forward or back is routine.
