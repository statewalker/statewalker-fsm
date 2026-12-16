# RESULT: to-tickets → `ToTickets`

One process, `processes/ToTickets`: `Configured → (AskTracker) → Gather → Draft ⇄ Quiz → Route → WriteFiles | Publish`.
Ends: `published`, `cancelled`, `unconfigured`, `checkFailed`, and the engine's `failed` / `timedOut`.

## check.sh (scripted stand-ins): `logs/check/summary.txt`

```
PASS       ask-tracker (published)
PASS       cancelled (cancelled)
PASS       check-bound (checkFailed)
PASS       check-once (published)
PASS       gather-failed (failed)
PASS       github-issue (published)
PASS       local-csv (published)
PASS       publish-check-failed (checkFailed)
PASS       revise-check-once (published)
PASS       revise-same-twice (published)
PASS       revise (published)
PASS       spec-rename (published)
PASS       unclear (published)
PASS       unconfigured (unconfigured)
```

No `AMBIGUOUS` line. 14/14 PASS.

| Path | What it shows |
|---|---|
| local-csv | local tracker: one file per ticket under `.scratch/csv-export/issues/NN-<slug>.md`, template fields, blockers first |
| github-issue | issue `#7` as reference: its body and comments in `context.md`, `parent` 7, issues created with label and parent |
| spec-rename | spec path as reference; wide refactor as expand → 2 migrate → contract (contract blocked by both migrates) |
| ask-tracker | tracker not configured: the form tells the user to run `/setup-matt-pocock-skills`; answer `github` + label `agent-ready` used |
| unconfigured | that form declined → end `unconfigured` |
| cancelled | Quiz declined → end `cancelled`, nothing published |
| revise | one revision with feedback (person loop) |
| revise-same-twice | the same feedback twice (person loop, same answer) |
| unclear | "revise" with blank feedback → asked again (asked until given) |
| check-once | Draft's check fails once (forward blocker), fixed on send-back |
| check-bound | Draft's check fails three times → `checkFailed` |
| revise-check-once | a revision whose new ticket fails the check once; feedback kept across the send-back |
| gather-failed | a reference (`#42`) that does not exist → Gather `failed` |
| publish-check-failed | the tracker leaves a ticket without an issue → `checkFailed` at once (no re-post) |

## Real agent: `logs/check/summary-claude.txt`

```
PASS       real-github-issue (published)
```

Path `paths/real-github-issue.json`: tracker `github`, reference `#7`, one revise round ("Make escaping commas and quotes in cells its own ticket, blocked by the first export ticket."), then approve. About 4 minutes; Gather, Draft ×2, Publish ran on the real CLI agent.

What the files showed:
- `context.md`: the request, issue #7's full body and both comments (read with `tracker.sh view 7`).
- Draft 1: 3 tickets: `prefactor` "Make the Filter applicable on the server as well as the report page" → slice "Export the filtered report as a streamed CSV" (blocked by 1) → slice for commas/quotes (blocked by 2). Uses the glossary words (Report, Filter, Export, Account) and cites ADR 0001 (streaming). No file paths or code.
- Draft 2 (after the feedback): the same three tickets; ticket 3 retitled "Escape commas and quotes in CSV cells…". The real agent's first draft already had escaping as its own ticket, so the revision changed little; its blocker (ticket 2, the export ticket) matches the feedback.
- Tracker (`fixtures/tracker/log.jsonl` of the run): 3 `create` operations (#8, #9, #10), each labelled `ready-for-agent`, parent 7, native blocking #9←#8, #10←#9; no `close`, `edit` or `comment`, so the parent issue was not modified. Bodies follow the issue template (Parent, What to build, Acceptance criteria) with no "Blocked by" section, as the source says for native edges.
- The real Draft never failed the check: the Draft check loop was driven by the stand-in only (check-once, check-bound, revise-check-once).

## Runs it took

- validate: 3 by hand (`logs/01…03`) + 1 inside each check.sh run.
- check.sh: 2 (1 scripted, all paths: `logs/04-check.txt`; 1 real: `logs/05-check-real.txt`).

## Outside resources and their fakes

| Resource | Parameter | Fake |
|---|---|---|
| the codebase | `repo` | `fixtures/repo`, a git repository built by `fixtures/setup.sh` from `processes/ToTickets/scripted/fake.json` (README, `CONTEXT.md` glossary, ADR 0001, the spec `docs/specs/rename-account-id.md`, three source files) |
| the issue tracker | `trackerDir` | `fixtures/tracker/tracker.sh` (`tracker.cjs`): view, list, create with native `--blocked-by`, `--label`, `--parent`; edit, comment, close; every write logged to `log.jsonl`; issues #6, #7 from the same `fake.json` |
| tracker configuration (from `/setup-matt-pocock-skills`) | `tracker`, `readyLabel` | start parameters; the `AskTracker` form when `tracker` is missing |
| the conversation / plan | `request` | start parameter |
| `/setup-matt-pocock-skills` | — | not called: only named in the form's message (the user runs it) |

## Ambiguities and decisions

- **Tracker not configured** ("tell the user to run /setup-matt-pocock-skills"): a later step needs the value, so (patterns.md, "A notice…") a data decision `Configured` and a form `AskTracker` whose message carries the notice; its decline is the end `unconfigured`.
- **Quiz declined**: the source names no non-success end, so a new end `cancelled` (`status: "cancelled"`).
- **Explore (step 2, "optional")** is merged into `Draft`: the exploration only serves the draft, and "if you have not already explored" is a condition only the agent can judge.
- **Local files**: the `.scratch/<slug>/issues/NN-<slug>.md` files are written as the run's output files by the `WriteFiles` handler (computed paths), not into the `repo` fake. `**Status:**` carries `readyLabel` (default `ready-for-agent`).
- **"An issue number or URL" as reference**: always read on the tracker given by `trackerDir`, even when the configured tracker is local; any other reference is a path in `repo`.
- **"Make each ticket its sub-issue"**: `--parent` on the tracker CLI when `parent` is a number; the body also carries the template's Parent section.
- **"Work the frontier" / "blockers first"**: an order, not a step: the Draft check requires every blocker to be an earlier ticket, so numbering order is a valid publish order and the graph has no cycle.
- **Checks on the draft** (engine): numbering 1..n, title, slug, what it delivers, ≥1 criterion, blockers earlier, prefactor blocked only by prefactor, each migrate blocked by an expand, contract/integrate blocked by every migrate. A failed check sends the draft back (bounded: the third failure ends `checkFailed`).
- **Soft rules kept in the prompt only** (no consequence in the source): vertical slices through every layer, one fresh context window, glossary vocabulary, ADRs, no file paths or snippets.
- **Publish check**: posting is an outside effect, so a published list missing a ticket or a blocker link ends `checkFailed` at once (no send-back, no second post).
- `disable-model-invocation: true`: out of scope (who may start the skill).
- The person is one role, `requester`, for both forms.

## Untested

- `timedOut` on Gather, Draft, Publish (routed to the root end like `failed`).
- `failed` of Draft and Publish (no honest input makes them write nothing; Gather's `failed` path covers the route to the end); Gather's `failed` for a `parentIssue` that is neither a number nor `none`.
- `publish-check-failed` is stand-in only: its "tracker refuses the last issue" is keyed on the feature slug `weekly-digest`; the fake tracker has no refusal switch.
- The `integrate` kind (batches that cannot stay green alone): checked by the trigger, not drawn by any stand-in.
