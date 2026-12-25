# RESULT — eval i14 s6-to-tickets-skill

Process library: `processes/ToTickets` (one process, 10 leaves; 4 agent states: Gather, Explore, Draft, PublishIssues).

## check.sh (scripted, every path) — `logs/check/summary.txt`

```
PASS       ask-tracker-revise (published)
PASS       cancelled (cancelled)
PASS       draft-check-failed (checkFailed)
PASS       draft-wrong-once (published)
PASS       issues-native (published)
PASS       issues-plain-wide (published)
PASS       local-explore (published)
PASS       publish-refused (checkFailed)
PASS       reference-missing (failed)
PASS       unconfigured (unconfigured)
```
No AMBIGUOUS line.

## Real agent — `logs/check/summary-claude-real-issues-native.txt`

```
PASS       real-issues-native (published)
  agent    agent.Draft.1.json: claude
  agent    agent.Explore.1.json: claude
  agent    agent.Gather.1.json: claude
  agent    agent.PublishIssues.1.json: claude
```
Path: tracker `trackers/native`, reference issue `7`, explore on. Every agent state ran with the real CLI. What its files show:
- `context.md`: the request, issue #7's body and ana's comment ("only overdue invoices").
- `exploration.md`: Current state, Glossary (Invoice, Account, Money…), ADRs (0003), Prefactoring.
- `breakdown.md`: 4 tickets — 1 make `formatMoney` the only formatter (prefactor), 2 give Invoice a currency/issue date/billing period, 3 CSV download (blocked by 1, 2), 4 status filter incl. overdue (blocked by 3); plus a "Notes for the review" section.
- Tracker log (`world/trackers/native/log.jsonl`): 4 `create` with `ready-for-agent` and `parent:7` in ticket order (#8–#11), 3 native `block` links, only `view` on #7 (no close/edit/comment), no refused call. Bodies have Parent, What to build, Acceptance criteria and no "Blocked by" (native edges), per the template.
- Where it went another way than the stand-in: 4 tickets instead of 3; ticket 2 is a data-model (horizontal) ticket, against the vertical-slice rules; it names `formatMoney`, a code identifier, which the source's "avoid file paths or code snippets" discourages. Neither is checked by a trigger (see below). It took no loop (first draft accepted by the scripted answer; the Draft check passed first time). Loops are tested by the stand-in paths only.

## Runs it took

- validate: 2 (01: P1 + A3 before code; 02: valid, no warnings). check.sh also validates on each run.
- check.sh: 3 (scripted all → 10/10; scripted real-issues-native → expected fake-only FAIL; claude real-issues-native → PASS).

## Outside resources and fakes

| Resource | Parameter | Fake |
|---|---|---|
| Codebase (glossary, ADRs, specs) | `repo` | `fixtures/repo`, written by `fixtures/setup.sh` from `processes/ToTickets/scripted/fake.json` |
| Issue tracker | `tracker` (`local` or the tracker's folder) | `fixtures/trackers/{native,plain,rejecting}` + `fixtures/bin/tracker` (node CLI: info/list/view/create/block/comment/edit/close, log in `log.jsonl`) |
| Tracker refusing (outside effect fails) | case `rejecting` | switch `fixtures/.server/rejecting.json` (refuses creates after the first), named by no prompt |
| Reference (spec path or issue) | `reference` | `repo/docs/specs/*.md`, issue #7 / #3 in the trackers |
| `/setup-matt-pocock-skills` | — | named in AskTracker's message only; the user runs it (out of run) |
| Conversation context | `request` | path params |

## Ambiguities and decisions

- Tracker missing: `CheckTracker` → `AskTracker` form whose message tells the user to run `/setup-matt-pocock-skills` or name the tracker; blank answer re-asked; decline → end `unconfigured` (the tracker is needed by every publish step).
- Label vocabulary: `readyLabel` parameter, default `ready-for-agent` ("unless instructed otherwise"); also used for the local `Status:` line.
- "If you have not already explored": boolean parameter `alreadyExplored` (default false).
- References: spec path or issue number. URLs: no fake web; the prompt covers paths and issue numbers only (`WebFetch` not granted). Untested.
- Quiz decline: no non-success end in the source → new `cancelled` end (nothing published).
- "Iterate until the user approves": unbounded person loop (Quiz:revise → Draft); a `revise` naming nothing is re-asked (`unclear`).
- "Work the frontier": read as the publishing order (blockers first); working the tickets afterwards is out of scope.
- Local files at computed paths: written by the code state `WriteLocal` from the ticket template (code.md), not by an agent.
- Native blocking vs text: one agent state, the fact returned in `edges`; fake has both kinds (`native`, `plain`), both on scripted paths; real path native only.
- Partial publish: `PublishIssues` check fails at once → root ends `checkFailed` with `posted` naming the issues the tracker holds (`publish-refused`: `["#8"]`).
- Draft check (bounded, 3 tries → `checkFailed`): numbering, required parts, blockers earlier (dependency order, no cycle), prefactor/expand first, expand–contract edges, kebab slug, breakdown lines.

## Untested / listed

- Vertical-slice rules (complete layers, demoable, fits a context window) and "avoid file paths or code snippets": prompt-only; the real run broke both mildly (see above).
- `timedOut` routes of the 4 agent states: untested (no path, per testing.md).
- `failed` of Explore, Draft, PublishIssues: one `failed` path (Gather, missing spec) covers the root end they all lead to.
- AskTracker decline and Quiz decline lead to different ends; each has its path.
- Real agent on the local, plain-tracker, refusing-tracker and wide-refactor variants: stand-in only.
