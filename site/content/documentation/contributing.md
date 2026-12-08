---
title: Contributing
description: "How to set up the repository, run the tests and the site, record a change with a changeset and open a pull request."
---

StateWalker FSM is developed on
[GitHub](https://github.com/statewalker/statewalker-fsm). Bug reports, fixes, examples and
documentation are welcome. Before a large change, open an issue to discuss it.

## Prerequisites

- Node.js 24
- pnpm 10, through Corepack: `corepack enable`
- Git

## Local development

```bash
# Clone your fork
git clone https://github.com/YOUR_USERNAME/statewalker-fsm.git
cd statewalker-fsm

# Install dependencies
pnpm install

# Run tests
pnpm test

# Type-check and lint
pnpm typecheck
pnpm lint:check

# Build the packages
pnpm build

# Serve this site with live reload
npx -y @statewalker/site-astro@0 dev site
```

The packages live in `packages/`, each with its own tests; the site's pages are in `site/` (see
its `README.md`).

## Recording a change

For a change users will notice in a published package, run `pnpm changeset` and commit the file
it writes with your change: it names the packages, the version bump and the changelog text.
Releases are made by CI from these changesets; nobody publishes from a local checkout.

## Pull requests

1. Branch from `main`.
2. Add tests for new behaviour, and a regression test for a bug fix.
3. Make sure `pnpm test`, `pnpm typecheck` and `pnpm lint:check` pass.
4. Open the pull request with a short description of the change and how you tested it.

## Bug reports

Open an [issue](https://github.com/statewalker/statewalker-fsm/issues) with:

- the configuration and code that show the problem, as small as you can make them;
- what you expected and what happened;
- the `@statewalker/fsm` version (e.g. 0.39.3), and the browser or Node.js version.
