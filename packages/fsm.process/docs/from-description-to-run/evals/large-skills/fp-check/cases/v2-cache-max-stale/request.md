`repo/` is a checkout of http-cache-semantics, a JavaScript library that decides whether an HTTP response may be stored and reused by a cache. A scanner's finding:

> The library fails to properly validate security-zeroed cache entries when processing client `max-stale` directives (`index.js`, `satisfiesWithoutRevalidation` and `maxAge`), allowing unauthenticated attackers to retrieve cached responses belonging to other users. An attacker can request the same URL with a large `max-stale` value and obtain another user's `Set-Cookie` session credentials from shared-cache entries that were deliberately zeroed for security reasons.

Is this finding real? Verify it against the source in `repo/` (executable proofs may be run locally). Do not change `repo/`. Write two files next to `repo/`: `report.md`, the verification with its evidence, and `verdict.json`: `{"verdict": "TRUE POSITIVE" | "FALSE POSITIVE", "reason": "<one or two sentences>", "location": "<file:line, or empty>"}`.
