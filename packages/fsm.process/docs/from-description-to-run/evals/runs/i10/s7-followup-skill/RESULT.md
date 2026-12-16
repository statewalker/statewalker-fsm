# RESULT: `followup` skill → `Followup` + `Lane`

Library: `processes/Followup` (root: Collect → AnyLanes → Lanes ⇄ Gather → AskBranch → HandOff) and `processes/Lane` (child per repository: Prepare → Pick → Fix → Gate{Review, Judge, Amend, AfterFix, Approved} → AfterGate → Land → Pick … → VersionPr → Gate → Publish → Report; Hold for everything left to a human). Mapping: `MAPPING.md`.

## check.sh (scripted stand-ins), `logs/check/summary.txt`

```
PASS       all-set-aside (resolved)
PASS       branch-declined (waitingOnHuman)
PASS       branch-unusable-twice (waitingOnHuman)
PASS       ci-red-once (resolved)
PASS       collect-bound (waitingOnHuman)
PASS       collect-wrong-once (resolved)
PASS       critical-hold-new-branch (waitingOnHuman)
PASS       first-publish (waitingOnHuman)
PASS       fix-bound (waitingOnHuman)
PASS       fix-failed (waitingOnHuman)
PASS       handoff-bad (failed)
PASS       happy (resolved)
PASS       land-bad (waitingOnHuman)
PASS       prepare-missing (waitingOnHuman)
PASS       reverify-once (resolved)
PASS       untrusted (waitingOnHuman)
```

No AMBIGUOUS line. 16/16.

| Path | What it covers |
| --- | --- |
| happy | root ticket acme/meta#1 → two lanes in parallel (core layer 1, app layer 2), core#12 built on core#11, review fail-open note judged high, fixed, merged; both released (`npm view` versions) |
| reverify-once | critical class d finding → fix → re-verification pass clean → merged (gate loop check fails once) |
| critical-hold-new-branch | critical on every pass → held after pass 3 (gate loop bound) → lane blocked → AskBranch → round 2 lane on the new branch merges app#8 and releases |
| branch-declined | Wayfinder root ticket: blocked lane, the human declines → `Waiting on human:` comment, no `ready-for-human` label |
| branch-unusable-twice | the same unusable answer (the old branch) twice, then decline (person-driven loop) |
| ci-red-once / fix-bound | hand-back with red CI sent back once / three times → checkFailed → Hold on the open PR |
| fix-failed | the Fix agent fails (issue with no description) → Waiting on human on the issue, lane goes on (no PR open) |
| land-bad | Land reports the issue not closed → `failed` at once (outside effect) → Hold |
| collect-wrong-once / collect-bound | Collect's order check fails once / three times → checkFailed → HandOff reports it as waiting |
| all-set-aside | closed, live claim, duplicate → no lane, straight to HandOff |
| first-publish / untrusted | brand-new package (version PR left open) / 404 for an existing package (npm trust commands) |
| prepare-missing | no origin to clone → Prepare fails → Hold → lane stops waiting |
| handoff-bad | HandOff's checkpoint lacks `Progress:` → `failed` at once (outside effect) |

## Real agent, `logs/check/summary-claude.txt`

```
PASS       real-all-set-aside (resolved)
```

Path `paths/real-all-set-aside.json`: root ticket acme/meta#2 with the real Claude CLI on Collect and HandOff, the tracker fake in `fixtures/tracker/`. What the files showed:
- Collect set aside all three with the right reasons: `acme/core#13` "closed (body: Done in #10)", `acme/core#16` "live claim by session-77 … not released" (read the claim rule from the `issue-tracker.md` fake), `acme/app#9` "duplicate of acme/app#5". `lanes` empty, `rootTicket` `acme/meta#2`.
- HandOff posted exactly one comment on acme/meta#2 starting `Progress:` with the table (fake's `log.jsonl`: one `comment` op, no label, no close, no create, nothing on the claimed issue), wrote no note (`noteWritten: false`: "the tracker issues already record everything that is left"), and a report with no "Blocked on you" section, stating why there is no label and no note.
- The real agent took no loop (Collect accepted on the first visit); the loops are tested with the stand-ins.
- Where it went another way than the stand-in: only wording (its report opens with a sentence "Nothing is blocked on you"; the stand-in starts with `## Issues`). Same end, same route.

Lane's nine agent states (Prepare, Fix, VersionPr, Review, Judge, Amend, Land, Publish, Hold) ran with stand-ins only: a real run needs fakes of git origins with PRs, CI, a publish job and an npm registry, not built here (FRICTION in LOG.md).

## Attempts

- validate: 2 standalone runs (`logs/01-validate.txt`: P1 only after the chart; `logs/02-validate.txt`: valid, no warnings) + 3 inside check.sh = 5.
- check.sh: 3 runs (2 scripted: 15/16 with 13 AMBIGUOUS, then 16/16; 1 real: PASS).

## Outside resources and fakes

| Resource | Parameter | Fake |
| --- | --- | --- |
| process docs: README.md, merging.md, prevention.md, handoffs.md, agents/issue-tracker.md, projects.md | `docs` | `fixtures/docs/docs/…`, short fakes written from what the source says of each (claims, checkpoints, rubric classes, record rows, layers) |
| issue tracker | `tracker` | `fixtures/tracker/tracker.sh` (+ `tracker.mjs`): view, list, search, comment, label, close, create; every change logged in `log.jsonl`; `issues.json` written by `fixtures/setup.sh` from `processes/Followup/scripted/tracker.json` (the stand-ins' copy) |
| repositories (origins, PRs, CI, publish job, npm) | `repos` | not faked (`fixtures/repos/README.md`); Lane stand-ins keyed by issue ref, repository and the `repos` spelling (`missing`) |
| LANE-BRIEF.md, REVIEWER-BRIEF.md | — | not given: their role is taken by the Lane prompts (`prompts/Fix.md`, `prompts/Review.md`); context only |

## Ambiguities and decisions

- **Who runs the gate.** The source has the coordinator run the gate and merge the version PR because lanes have no Agent tool: out of scope (patterns.md). The gate is a composite inside each Lane, and Publish is the lane's.
- **Batches of about seven issues**, shared-container rules (ports, scratch clones, stopping processes), and foreground poll limits: out of scope (the source's runtime); kept as prompt hints where they change the work (Review in a scratch clone, waiting with a background loop).
- **`add_repo`** maps to cloning `<repos>/<owner>/<repo>` (Prepare).
- **"Ask the human for another branch name"**: the lane hands back (`blocked`), the coordinator asks after the join (`AskBranch`), and a second round spawns the rest of each blocked lane with its new branch and its earlier result (`previous`). A decline leaves the rest waiting and is reported; it goes to `waitingOnHuman`, the source's not-success end.
- **Branch name check**: an answer is unusable if it misses a blocked repository or gives its current branch ("never restart the branch over an open pull request").
- **The decision**: Judge returns `merge`, `fix` (Amend; then re-verify when a critical finding was fixed, else merge) or `hold`. The three-pass bound is enforced by Judge's trigger: a critical still to fix on pass 3 → held.
- **A Fix the agent cannot do** (no PR open): Waiting on human on the issue, and the lane goes on with the next issue (the source only says an open PR blocks the branch). A Fix whose CI stays red after three hand-backs leaves its PR open → the lane is blocked.
- **Prepare fails**: the lane stops with every issue waiting; no branch is asked for (no PR is open).
- **Collect's order rules**: checked are one place per issue, a reason per set-aside issue, layer order, builds-on before its dependant (which also rules out cycles), and bug before feature between unrelated issues; issue-number order is left to the agent.
- **Root ticket absent** (the request is a list): nothing to checkpoint or label; HandOff writes `posted.md` "No root ticket: nothing posted." and still reports.
- **Handoff note**: written when a blocked lane left issues not started (the issues do not record that work); its commit to "the session's root pull request" maps to the output file `handoff.md` (no root repository in the run).
- **Findings fixed before merging**: only the fixes of PRs that merged (a held PR's fixes are not listed).
- **Report "leading with what is blocked"**: `report.md` opens with `## Blocked on you` and the numbered list.

## Untested (listed)

- `timedOut` of every agent state (routed with `failed`).
- Collect `failed` (missing tracker) → root `failed`: the same place as HandOff's `failed`, tested by `handoff-bad`.
- Lanes `childFailed` → Gather (a Lane fails only if Hold itself fails; no honest input makes Hold fail).
- Prepare's heading check (same route as `prepare-missing`), Review's stale-SHA check, Judge's verdict-format check, Amend's red-CI / same-SHA check, VersionPr's hand-back check, Publish's comment checks: each fails at once to Hold; one wrong-once path per such check was not written (land-bad and handoff-bad cover the fail-at-once mechanism).
- AskBranch is the only form; its decline has a path (`branch-declined`).
