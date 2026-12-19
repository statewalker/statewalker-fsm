# workerd's Workflows engine, as the reference

`workflows.js` is Cloudflare's open-source Workflows engine, copied unchanged from
[cloudflare/workerd](https://github.com/cloudflare/workerd) at tag `v1.20261207.1`,
`src/workerd/server/workflows/workflows.js` (Copyright (c) 2026 Cloudflare, Inc., Apache-2.0,
<https://opensource.org/licenses/Apache-2.0>; its header keeps the notice).
sha256 `7c2cf50fe5745f95d4a9da02ad2e2e3f78dee6448671435a1be14969aab01056`.

It is a test fixture only, never shipped: the conformance tests
(`../conformance.test.ts`, statewalker/statewalker-root#884) run the same workflow code on it and
on the FSM engine's step API, and compare what each observes. `harness.ts` hosts it in-process,
as CellB hosts it (statewalker/cellb.dev#494): `cloudflare-workers.ts` stands in for
`cloudflare:workers` (the package's Vitest config aliases it), each instance is one `Engine` over a
storage kept in memory, and the tests move `Date` and fire the instance's alarm themselves.
