# PROTOTYPE — product report UI layouts

Throwaway. It answers one question: **which arrangement should the report-generation UI take —
centred on the chat, on the document, on the process, or on its graph?** Four layouts show the same live
process (the engine and fake-data product-report package of `../process-explorer`), switchable on one
page.

| `?variant=` | Layout | The main surface | Where the rest goes |
| --- | --- | --- | --- |
| `chat` | A · Chat-centred | the conversation: stages, worker waves, stops and the report arrive as generative UI cards; stops are answered inline or by typing | sources, full report and a worker open in a side sheet |
| `document` | B · Document-centred | the report page from the first second: template sections, then text filling in with citations, then the Portable Text editor; nothing else on the page | outline on the left; on the right, tabs *Your input* (every stop's form; it comes forward by itself when the process stops for you), Assistant, Process, Sources |
| `process` | C · Process-centred | a five-stage pipeline with steps and worker progress, the FSM chart of the selected stage, and an inspector holding the state's data, exits and — when it waits — its form | assistant and document in side sheets |
| `graph` | D · Graph-centred | the process graph as the explorer draws it: every state a collapsible panel with its own chart, sub-state panels nested inside, the active path open at every level; a worker opens as its own graph with breadcrumbs back | inspector (the same as C) on the right; document in a side sheet |

## How to run it

1. `pnpm install` and `pnpm --filter "./packages/*" build` at the repository root (this installs `../process-explorer` too, whose engine it imports)
2. `pnpm dev` and open http://localhost:5288/, or `pnpm build` and open `dist/index.html` (one
   self-contained file).
3. Use the dark bar at the bottom: ← → (or the arrow keys) switch layout; then theme, dark mode,
   **Start / Restart**, **Autopilot** (a scripted user answers the stops) and pace. Layout, theme
   and dark mode are kept in the URL: `?variant=document&theme=violet&dark=1`.

## Why it is the way it is

- **One process, four arrangements.** `src/process/store.ts` wraps one engine for all layouts, so
  switching layout mid-run keeps the run; the comparison is about arrangement only.
- **The explorer's widgets are rebuilt from standard shadcn parts** (`src/widgets/`): data views
  (examples, template, docset, table of contents, a part's extraction, document viewer), the five
  stop forms, the report document, and the process views (stepper, steps, workers, FSM chart,
  activity). Layouts only place them. The graph layout's nested panels are the one exception:
  they are the explorer's own `panels.js` HTML, themed in `src/index.css`, because the point of
  that layout is to show that exact visualization.
- **Stops call the package's intents** — the same functions the explorer's buttons and the
  autopilot call — so the process reacts identically in every layout.
- **The chat is assistant-ui on an external-store runtime.** The store turns process progress into
  a feed; process entries are tool calls rendered as standalone generative UI (`stage`, `workers`,
  `askUser`, `report`, `delivered`). Typed messages go to the package's `steer` intent ("drop
  views", "rename team to Adoption team", "look in FAQ for a11y", "revise risks: …"). There is no
  LLM: replies are the process's own. assistant-ui runs fully in the browser; CopilotKit would
  need its runtime server.
- **Themes are shadcn CSS variables**: zinc is the base, `data-theme` on `<html>` overrides the
  primary palette (blue, violet, rose, green, orange), `.dark` switches mode. Components use only
  semantic tokens, plus three process tokens (`state-user`, `state-done`, `state-warn`).

## What will surprise you

- A stop form appears in one place per layout: inline in the chat (A), in the *Your input* tab (B), in the
  inspector (C and D). The side chats of B and C say where to answer instead of repeating the form.
- The report is editable only while the process waits at *Review report*; a requested revision
  rebuilds the document and drops manual edits.
- `dist/index.html` is about 2 MB: React, assistant-ui and the Portable Text editor are inlined.
- The floating bar is a prototype control, not part of any design.
