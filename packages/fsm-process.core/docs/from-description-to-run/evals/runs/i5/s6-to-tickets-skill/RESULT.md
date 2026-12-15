# RESULT: to-tickets skill → `ToTickets`

Library: `processes/ToTickets` (one process, 11 leaves, 4 agent states: `Gather`, `Explore`, `Draft`, `PublishTracker`).

## Scripted run (`check.sh .`, logs/check/summary.txt)

```
PASS       cycle-limit (failed)
PASS       cycle-recovered (published)
PASS       explore-failed (published)
PASS       gather-failed (failed)
PASS       local-explore (published)
PASS       quiz-declined (cancelled)
PASS       revise-split (published)
PASS       revise-unchanged (published)
PASS       setup-declined (notConfigured)
PASS       setup-missing (published)
PASS       setup-unusable (published)
PASS       tracker-issue (published)
PASS       wide-refactor (published)
```

No AMBIGUOUS or VACUOUS line.

| Path | End | What it shows |
| --- | --- | --- |
| local-explore | published | codebase explored, prefactor ticket 01 first, local files with blockers and status |
| tracker-issue | published | reference = issue 7 read from the tracker (comments in context.md), parentIssue 7, PublishTracker |
| revise-split | published | Quiz → revise ("split") → Draft round 2 → 3rd ticket `03-show-balance` |
| revise-unchanged | published | the same feedback twice (loop with unchanged data), Quiz 3 visits |
| wide-refactor | published | `explored: true` skips Explore; expand → 2 migrate batches → contract, contract blocked by both batches |
| setup-missing | published | no tracker: notice + `setup` form; ready label from the answer used in the files |
| setup-unusable | published | the `setup` form asked again (tracker without doc), then the tracker route |
| setup-declined | notConfigured | `setup` form declined |
| quiz-declined | cancelled | breakdown form declined |
| gather-failed | failed | no context and no reference |
| explore-failed | published | codebase path missing: Explore fails, breakdown goes on without exploration |
| cycle-recovered | published | Order sends a cyclic draft back, fixed; after a revise the try counter restarts (enters the loop a second time; `tries` = 1 at the end) |
| cycle-limit | failed | three cyclic drafts: Order ends `failed` |

Untested: `Draft` `timedOut`/`failed` (both lead to the root `failed` end, tested through `Gather` and `Order`), `PublishTracker` `failed` (same end).

## Real agent (`check.sh . claude real-tracker-revise`, logs/check/summary-claude.txt)

```
PASS       real-tracker-revise (published)
```

Path `paths/real-tracker-revise.json`: reference `issue 7` in the fake file tracker, the user asks once to split the balance display out, then approves. Route: CheckSetup → Gather → NeedExplore:skip → Draft → Order → Quiz:revise → Draft → Order → Quiz:approved → PublishRoute:tracker → PublishTracker:published. About 4 minutes.

What the files showed (read against the outcomes):

- `context.md`: Goal, Requirements, Constraints, Reference, with issue 7's body **and both comments** (partial redemption is a must; every redemption writes a Ledger entry per ADR 0003).
- `breakdown.md` round 1 had 4 tickets; round 2 has 5: the split asked for became "Show the remaining gift card balance on the account page", the rest kept. Vertical slices (each names schema/API/UI/tests in its criteria), ADR 0003 respected, no file paths. Edges valid (Order passed both rounds).
- Tracker (`fixtures/tracker` after the run): issues 8–12 created in dependency order, each `parent: 7`, label `ready-for-agent`, native `blockedBy` with real ids (9←8, 10←9, 11←8, 12←9,11), bodies follow the issue template (Parent, What to build, Acceptance criteria; no "Blocked by" section since edges are native). `next-id.txt` = 13. Issue 7 unchanged (still `needs-triage`, open, same body and comments).
- `published.md`: `01 -> #8 …` to `05 -> #12 …`.

Where the real agent went another way than the stand-in: it returned `parentIssue` as a number (`7`), the stand-in as a string (`"7"`); harmless (only used in the prompt). It drew more and finer slices (full vs partial redemption separate, "list my gift cards" before "show balance"). It never drew a cycle, so the `Order` send-back loop is exercised by stand-ins only (cycle-recovered, cycle-limit).

## Effort

- validate: 2 direct runs (#1 only P1, as step 2 expects; #2 valid), plus the validate inside each check.sh run (all ok).
- check.sh: 5 runs: 4 scripted (1 path, then all: 11/13, 12/13, 13/13) and 1 with the real agent (1/1).
- Wall time: 00:37:03 → 00:46:26 (about 10 minutes).

## Outside resources and their fakes

| Resource | Parameter | Fake |
| --- | --- | --- |
| conversation context | `context` | text in each path |
| reference (spec path / issue) | `reference` | `issue 7` in the fake tracker |
| codebase | `repo` (+ `explored`) | `fixtures/repo`: README, GLOSSARY, ADR 0003, a spec, checkout code; `git init` by `fixtures/setup.sh` |
| tracker + triage labels (from `/setup-matt-pocock-skills`) | `tracker` = `{ kind: "local" \| "tracker", doc?, readyLabel? }` | `fixtures/tracker`: `TRACKER.md` (the tracker doc: read/create issue, native `blockedBy`, sub-issue `parent`, labels), `next-id.txt`, `issues/7.json` |
| the user's project (local ticket files) | – | output files of the run, `.scratch/<feature-slug>/issues/NN-slug.md` |
| `/setup-matt-pocock-skills` (another skill) | – | only named in the `AskSetup` notice; its result is the `setup` form's answer |

Both fakes are written by `fixtures/setup.sh` from `processes/ToTickets/scripted/fakes.json`, the stand-ins' copy.

## Where the source was ambiguous, and what I decided

- **"If not, tell the user to run /setup-matt-pocock-skills."** Not said whether the skill stops. Decided: a form with the notice that asks which tracker was configured; asked again when a real tracker has no doc; declined ends `notConfigured`.
- **"triage label vocabulary"**: only `ready-for-agent` is used; modelled as `tracker.readyLabel` with `ready-for-agent` as fallback in code ("unless instructed otherwise").
- **"Explore the codebase (optional)" / "If you have not already explored"**: explore when `repo` is given and `explored` is not true. A failed exploration is not an end (it is optional): the work goes on to `Draft`.
- **"numbered … in dependency order (blockers first)"**: needs valid edges; added the code state `Order` (engine) that checks blockers exist and there is no cycle, and numbers the tickets. A bad graph goes back to `Draft`, bounded at 3 tries (reset by a user revise), then `failed`. An honest agent rarely draws a cycle: the stand-in takes that loop only when the context says the author thinks two slices are "mutually dependent".
- **"Work the frontier"**: read as the publish order (dependency order) and, beyond that, how the tickets are worked after the process: out of scope.
- **"Iterate until the user approves"**: unbounded person-driven loop; declining the form ends `cancelled`.
- **"Quiz the user"** questions (granularity, edges, merge/split) are the form's message; the answer is `approve`/`revise` + free feedback, which reaches `Draft` as the rejection reason.
- **Local tickets** are written by code (deterministic template); a **real tracker** is agent work through the tracker doc, since the process cannot call a tracker from code. "If the source was an existing issue, make each ticket its sub-issue" uses `parentIssue`, set by `Gather` when the reference is an issue. "Do NOT close or modify any parent issue" is a prompt constraint, checked on the real path (`issues/7.json` keeps its label).
- **`disable-model-invocation: true`** belongs to the source's runtime: out of scope.
