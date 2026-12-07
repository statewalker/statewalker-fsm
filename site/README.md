# fsm.statewalker.com

The site of StateWalker FSM, at **https://fsm.statewalker.com**: `@statewalker/fsm-site`, built by
the statewalker site kit, [`@statewalker/site-astro`](https://www.npmjs.com/package/@statewalker/site-astro)
(`sw-site`). `site.json` says what the site holds (navigation, the package READMEs it renders as
pages, statistics); `content/` holds the pages written for the site, `design/` its look, `lib/`
the code its cells import.

```sh
pnpm install                                                  # at the repository root
npx -y @statewalker/site-astro@0.3.0 dev site                 # serve with live reload
npx -y @statewalker/site-astro@0.3.0 check site               # build, then open every page in Chromium
pnpm --filter @statewalker/fsm-site test                      # lib/machines.ts matches the examples
```

## How the pages run the packages

The cells import `@statewalker/fsm`, `fsm-charts`, `fsm-validator` and `fsm-viewer` from this
repository's sources: `site.json` `aliases` maps each name to its package's `src/index.ts`, so
the site always shows the code on its branch, with no build of the packages first.

| Path | What |
| --- | --- |
| `lib/live.ts` | `liveMachine(config)`: a `FsmProcessSync` drawn by fsm-viewer, a button per event the current state accepts, and the engine's trace; `setup` attaches a page's own handlers, `descriptions` shows the active state's description |
| `lib/machines.ts` | the configurations of `packages/fsm/examples`, which are Node scripts a page cannot import; `lib/machines.test.ts` fails when they drift apart |
| `lib/demo-machines.ts` | the machines of the pages ported from the old Observable Framework site (light bulb, self-driving traffic light, coffee machine, the builder's examples) |
| `lib/demos.ts` | what those demos draw beside the chart: a light bulb, a traffic light, the multi-layer schema (`public/components/fsm-multilayer.svg`) and download links |
| `design/` | the kit's shadcn/ui base design with a teal theme (`theme.css`), the chart styles (`fsm.css`) and the site's mark (`components/SiteTitle.astro`) |

## Publishing

`.github/workflows/site.yml` calls statewalker/statewalker-ci's reusable `site.yml`: it builds and
checks the site on every pull request (with a preview at `pr-<n>-fsm.httpeers.net`), and
publishes it from `main` to the httpeers static-site host under `fsm.statewalker.com`, with the
`site-publish` environment's `SITES_S3_*` key, which must be allowed to write the
`fsm.statewalker.com/` prefix of the `sites` bucket. Without the key the workflow builds and
checks only. The domain needs an `A` record to the httpeers server (163.172.46.87).

Statistics: Umami at stats.statewalker.com (`analytics` in `site.json`); previews send none.
