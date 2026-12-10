# Prototypes: process execution, visualization and debugging

Working prototypes of a process engine built on `@statewalker/fsm`: processes as hierarchical
state machines with sub-processes, their triggers and state handlers, every step dumped to git,
and the UIs that show and debug them. They are the material the engine's packages, UI elements
and apps are extracted from; none of them is published.

## Six prototypes, two of them reading their siblings' sources

```
protos/
  process-with-history/    the engine: process definitions, triggers, handlers, agents
                           (scripted or a CLI), a git commit per step, restore, alternatives,
                           migrations; two sample processes; Node, no bundler
  process-explorer/        explicit FSM stages with handler layers (actions, triggers, UI,
                           autopilot), a chart and a removable debugger; one HTML page
  process-explorer-a2ui/   the explorer as a backend that only streams A2UI messages, and a
                           React/shadcn view that renders them; in the browser or on Node
  process-ui-layouts/      four UI arrangements (chat, document, process, graph) of one live
                           process; imports its engine from ../process-explorer
  process-debugger-ui/     six debugger UIs over one debug session; imports its processes and
                           engine from ../process-explorer-a2ui
  fsm-lane-graph/          four single-file pages drawing a state machine as a commit-style
                           lane graph; open them in a browser, no build
```

## How to work here

1. Work on the `protos` branch; pull requests target `protos`, not `main`.
2. At the repository root:

   ```sh
   pnpm install                          # every package and prototype, one lockfile
   pnpm --filter "./packages/*" build    # the prototypes read @statewalker/fsm* from dist/
   ```

3. In a prototype: `pnpm test`, `pnpm typecheck`, `pnpm check` (Biome); its README says how to
   run it (`pnpm dev`, `pnpm build`, `pnpm demo:*`).
4. All prototypes at once, from the root:
   `pnpm -r --filter "./protos/*" run test` (and `typecheck`). The root `pnpm build` and
   `pnpm test` include them.

## Why it is set up this way

- **One workspace with the packages.** `@statewalker/fsm`, `fsm-charts` and `fsm-validator` are
  `workspace:^` dependencies, so a change to a package is seen by the prototypes at once, and a
  prototype can move code into `packages/` without changing how it is imported.
- **Every external dependency comes from the root catalog** (`pnpm-workspace.yaml`), because the
  shared CI's conventions check rejects any other version specifier, prototypes included.
- **One Biome config.** The root `biome.json` formats and lints everything; `protos/biome.json`
  extends it and only lowers the a11y rules and a few style rules (array-index keys, assignments
  in expressions, `any`, non-null assertions) to warnings. Code extracted into `packages/` meets
  the root rules unchanged.
- **Bundling is Rolldown everywhere**: directly in the explorers and the debugger
  (`build.mjs`, `scripts/bundle.mjs`), through Vite in `process-ui-layouts`. Tests run on Vitest.
- **Tests never need a configured git identity or a network.** The dump tests commit as the
  engine's own author, and the agents in tests are scripted stand-ins.

## What will surprise you

- `Failed to resolve entry for package "@statewalker/fsm"` (Vitest), or an unresolved import of
  it from a bundler, means the packages are not built: run step 2's build.
- Moving a prototype breaks the two that import their sibling by relative path
  (`../process-explorer`, `../process-explorer-a2ui`): their builds and tests fail with an
  unresolved import.
- `process-explorer/process-explorer.html` is a built page kept in the tree so it opens by
  double-click; `pnpm build` there rewrites it, and Biome skips it.
- `src/components/ui` and `src/components/assistant-ui` are vendored component sources (shadcn,
  assistant-ui); Biome skips them, so edit them by hand only when updating them from upstream.
