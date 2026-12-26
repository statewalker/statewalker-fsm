# RESULT: s3-triage-skill (eval i16)

## Summaries

`logs/check/summary.txt` (scripted, every path): 28/28 PASS, no AMBIGUOUS, no `MAPPING.md lacks`.

```
PASS attention-pick (applied)      PASS implemented (applied)        PASS rejected-bug (applied)
PASS attention-skip (shown)        PASS interpret-bound (checkFailed) PASS rejected-enhancement (applied)
PASS brief-agent (applied)         PASS list-bound (checkFailed)     PASS resume-grill (applied)
PASS configure (listedReady)       PASS needs-info (applied)         PASS unclear (unclear)
PASS conflict (applied)            PASS override-plain (applied)     PASS unconfigured (unconfigured)
PASS draft-bound (checkFailed)     PASS override-reject (cancelled)  PASS unusual-loop (applied)
PASS gather-bound (checkFailed)    PASS override-unusual (applied)   PASS verify-bound (checkFailed)
PASS gather-failed (failed)        PASS plan-cancel (cancelled)
PASS grill-bound (checkFailed)     PASS post-bound (checkFailed)
PASS pr (applied)                  PASS ready (listedReady)
PASS recommend-bound (checkFailed)
```

`logs/check/summary-claude-real-brief.txt`: `PASS real-brief (applied)`; agents Interpret, Gather, Recommend, Verify, Draft, Post ran on `claude`; not run by a real agent: Grill, List.

Runs: 4 `validate` (logs/01–04), 3 `check.sh` (05 all paths, 06 dry run of `real-brief`, 07 `real-brief` with claude).

## The real agent (step 5b): `paths/real-brief.json`

"Let's look at #11" (a bug with steps), the maintainer directing `bug`, `ready-for-agent`, no grilling. Ended `applied` on the expected route, no loop taken (no check sent anything back). Its files against the outcomes:
- `context.md`: every heading, `Searched:` naming src/, tests, glossary, ADRs and the tracker titles; it found PR #20 ("Fixes #11") itself and said it is unmerged.
- `recommendation.md`: `Category: bug`, `State: ready-for-agent`, `Already implemented: no`, reasoning that mentions PR #20.
- `verification.md`: `Result: confirmed`, `Code path: src/cart.js`, ran `total([{price:5,quantity:3}])` → 5.
- `comment.md`: disclaimer first, `## Summary`, `## Context` (verification, glossary, ADR 0002), `## Acceptance criteria` checklist.
- The fake's log: `label 11 --add "type: bug" --add agent-ready`, `comment` whose first line is the disclaimer, no `close`; `posted` read back.
Differences from the stand-in: the real agent read PR #20 (view, diff) during Gather and wove it into the brief; the stand-in does not. No fake mechanics leaked (it never named `.server`).

Not exercised by a real agent: `List` (attention/ready), `Grill` (Skill + ask), the wontfix and needs-info drafts, `Post` writing to `.out-of-scope/`. Real paths for those would be `real-attention`, `real-grill` (#15), `real-reject` (#13); not run (time).

## Outside resources and fakes

| resource | parameter | fake |
| --- | --- | --- |
| issue tracker | `config` (names `tracker -R acme/widgets`) | `fixtures/bin/tracker` → `fixtures/.server/tracker.mjs`; data from `processes/Triage/scripted/tracker.json` (setup.sh); log `fixtures/.server/log.jsonl`; refuses a call without `-R` |
| codebase | `repo` | `fixtures/repos/widgets` (cart bug, CSV export already built, ADRs, `.out-of-scope/colour-themes.md`); `node test/run.mjs` passes on it |
| tracker config (linked, lacked) | `config` | `fixtures/docs/tracker-config.md` (PRs in scope), `fixtures/docs/issues-only/tracker-config.md` (issues only) |
| `AGENT-BRIEF.md`, `OUT-OF-SCOPE.md` (linked, lacked) | `docs` | `fixtures/docs/skill/`, written from what the source says of them (brief sections `Summary`, `Context`, `Acceptance criteria`, `Why a human`; one file per rejected concept) |
| skills "grilling", "domain-modeling" | none | none: `Grill`'s prompt names them and says how to work without them |

## Ambiguities and decisions

- **Router**: the request is a start parameter `request`; an agent (`Interpret`) picks the mode. The source names no end for an unknown request: assumed end `unclear`.
- **"What's ready for agents to pick up?"**: an example with no section; modelled as mode `ready` of `List` (bucket `ready-for-agent`), end `listedReady`.
- **Label mapping missing** → notice pattern: `config` without default, `Config` decision, `Configure` form whose message is "run /setup-matt-pocock-skills"; decline → new end `unconfigured`.
- **"Wait for direction"**: read as the maintainer choosing category, state and whether to grill (`Direction`, pre-filled from the recommendation). Verification comes after it, as the source orders; its result does not reopen the decision (the source has nobody decide after it); `insufficient` only shapes the draft.
- **"Unusual" transitions**: read as leaving `ready-for-agent`, `ready-for-human` or `wontfix` for another state, unconfirmed. Checked after every setter of the target state: `Direction` (Assess) and `Interpret` (Override). Reject in Assess goes back to `Direction` with the reason; in Override (no choice form) to `cancelled`.
- **Conflicting state roles**: "ask before doing anything else" placed right after `Gather` (the labels are known only after reading), before any recommendation is shown; in Override the role replaces all state roles, no conflict check (the source says "trust them").
- **Override and the category**: "exactly one category role" is enforced in specific mode only; an override keeps whatever category the item has.
- **Override comments**: `ready-for-agent` comments only when the maintainer wants a brief (`WantBrief`); `wontfix`, `needs-info`, `ready-for-human` follow step 5's rules; `ConfirmPlan` shows role changes, comment and close before `Post`.
- **"needs-info returns to needs-triage once the reporter replies"**: the reply starts the work anew, so the run ends (`applied` with needs-info); a later run's `List` bucket 3 and `Gather`'s prior-notes reading take it up (waits.md: an end the run stops at).
- **"Resuming"**: `Gather` reads notes and answers; `Recommend` must write `## Since last triage` when notes exist.
- **Glossary/ADRs "inline"**: `Grill` writes the updated `GLOSSARY.md` and `docs/adr/*.md` as run outputs at the project's relative paths (agents.md), not into `repo`.
- **`.out-of-scope/`**: `Draft` writes `out-of-scope.md` and the slug (an existing entry that covers it keeps its slug); `Post` writes it into `<repo>/.out-of-scope/`.
- **Cast**: the reporter is out of run; every agent step is the `triager`; `Grill`'s questions go to the maintainer (assumed: the source does not say who answers the grilling).
- **Wontfix → ready-for-agent override** does not reopen a closed item (#31): the source names no reopen step; left as is.

## Declines (people.md)

| form | goes to |
| --- | --- |
| `Configure` | `unconfigured` (path `unconfigured`) |
| `Pick` | `shown`: the list was the work (path `attention-skip`) |
| `WantBrief` | on without a brief (path `override-plain`) |
| `Resolve`, `Direction`, `ConfirmUnusual`, `OverrideConfirm`, `ConfirmPlan` | `cancelled`, nothing posted (path `plan-cancel`; the others share it, untested) |

## Checks and loops

- Wrong-once paths: `Interpret` (`override-plain`: "move 32" → `#32`), `Draft` (`needs-info`: "please provide more info" refused), `Post` (`rejected-enhancement`: record without `closed`, re-read once).
- Bounds reached: every agent check (`*-bound` paths: three tries; `Post` two). Their failing inputs are honest-looking (a request with no number, a table instead of buckets) for `Interpret` and `List`; for `Gather`, `Recommend`, `Verify`, `Grill`, `Draft`, `Post` the stand-in keeps one item (#92–#97) sloppy: rules no honest input breaks, untested by the real agent.
- `failed`: `gather-failed` (item #99 not on the tracker). `timedOut`: no leaf timeouts.
- Wrong-once paths not written (over three checks): `List`, `Gather`, `Recommend`, `Verify`, `Grill`.
- Person-driven loops: `Configure` (blank twice), `Pick` (unlisted twice), `ConfirmUnusual` rejected twice then approved (`unusual-loop`).
