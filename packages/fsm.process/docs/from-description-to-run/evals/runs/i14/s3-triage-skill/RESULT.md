# RESULT: `triage` skill → process `Triage`

Library: `processes/Triage` (one flat process, 28 leaves: 8 agent states, 9 forms, 11 decisions). Mapping: `MAPPING.md`.

## check.sh (scripted, `logs/check/summary.txt`)

```
PASS       attention-pick (cancelled)
PASS       attention-shown (shown)
PASS       bug-needs-info (applied)
PASS       bug-ready-agent (applied)
PASS       bug-rejected (applied)
PASS       conflict-needs-triage (applied)
PASS       draft-bound (checkFailed)
PASS       draft-once (applied)
PASS       enh-implemented (applied)
PASS       enh-rejected (applied)
PASS       fetch-failed (failed)
PASS       labels-declined (unconfigured)
PASS       override-brief (applied)
PASS       override-labels-only (applied)
PASS       override-unusual-rejected (cancelled)
PASS       post-locked (notApplied)
PASS       pr-ready-human (applied)
PASS       ready-list (shown)
PASS       unusual-move (applied)
```

No `AMBIGUOUS` line. 19 paths: every end (`applied`, `notApplied`, `shown`, `cancelled`, `unconfigured`, `checkFailed`, `failed`) and every loop of MAPPING.md (Pick asked-until-given: `attention-pick`; FlagMove reject → Direction: `unusual-move`; Draft check: once `draft-once`, bound `draft-bound`; Grill's `ask` round: `bug-ready-agent`).

## Real agent (`logs/check/summary-claude-real-enh-implemented.txt`)

```
PASS       real-enh-implemented (applied)
  agent    agent.Assess.1.json: claude
  agent    agent.Draft.1.json: claude
  agent    agent.Fetch.1.json: claude
  agent    agent.Interpret.1.json: claude
  agent    agent.Post.1.json: claude
  not run by a real agent here: Grill ListQueue Verify
```

Path `paths/real-enh-implemented.json` ("Let's look at #20", an already-implemented enhancement): ended `applied` through Interpret, Fetch, Assess, Draft, Post with Claude. Checked on the fake itself: `fixtures/tracker/log.jsonl` holds the two label additions, the comment starting with the disclaimer and the close; `items/20.json` is closed with `type: feature` + `wontfix`; the repository is unchanged (`git status` empty: no `.out-of-scope/` write for an already-implemented wontfix).

- First real run (`logs/06-check-real-claude.txt`, `logs/check/real-enh-implemented.prev.txt`): PASS, but Draft was sent back once by my trigger, which demanded the comment hold `implementedAt` verbatim (`src/export.js (toCsv)`) where the agent had written "`toCsv` in `src/export.js`" (a correct pointer). The agent's own reason on the redraft (job `agent.Draft.2.json`): "The earlier comment did name the location, but not in the exact form `src/export.js (toCsv)`, so I'll use that wording verbatim." Fixed the check to the path part; second real run (`logs/09-check-real-claude.txt`): PASS, Draft once.
- What the files showed: `assessment.md` has the five sections, says where it looked (src/, test/, docs/adr/, GLOSSARY.md, a case-insensitive search), names `src/export.js` (`toCsv`), finds no resembling `.out-of-scope/` entry (names dark-mode.md as unrelated), and adds as an assumption that no customer-facing download exists. `comment.md` starts with the disclaimer and points to `src/export.js`. Real Assess went further than the stand-in (it noted the missing download path); the outcome is the same.
- Not run by a real agent: Grill, ListQueue, Verify (stand-in only). The real agent took no loop on the second run; the Draft loop is tested by the stand-in (`draft-once`, `draft-bound`).
- Branches a real agent decides (Interpret's mode, Assess's recommendation, Verify's result) run with the stand-in on every other path.

## Runs it took

- validate: 4 direct runs (`logs/01`, `02`, `03`, `07`), plus the one inside each check.sh.
- check.sh: 5 (`04` all scripted, `05` real path scripted, `06` real path claude, `08` all scripted, `09` real path claude). One more on a scratch copy of the work folder, with two wrong checks on purpose, to see the checks fail (not counted).

## Outside resources and their fakes

| Resource | Parameter | Fake |
|---|---|---|
| issue tracker (labels, comments, close, config: PRs in scope, who is external) | `tracker` + `tracker` CLI on PATH | `fixtures/bin/tracker` (+ `tracker.cjs`), data built by `fixtures/setup.sh` from `processes/Triage/scripted/tracker.json` into `tracker/`; every call in `tracker/log.jsonl`; switch `.server/locked.json` (#13 refuses comments) |
| the codebase, `GLOSSARY.md`, ADRs, `.out-of-scope/` | `repo` | `fixtures/repo`, made a git repo by `setup.sh` (fixed dates; branches `pr/30`, `pr/31`) |
| AGENT-BRIEF.md (linked, not given) | `briefGuide` | `fixtures/docs/AGENT-BRIEF.md`, written from what the source says of briefs |
| OUT-OF-SCOPE.md (linked, not given) | `outOfScopeGuide` | `fixtures/docs/OUT-OF-SCOPE.md`, written from the source's three sentences on the KB |
| label mapping ("should have been provided to you") | `labelMap` | given by paths; absent on `bug-ready-agent` and `labels-declined` |
| skills "grilling", "domain-modeling" | named in `prompts/Grill.md` | none: the prompt says how to work without them |
| `/setup-matt-pocock-skills` | notice in AskLabels | none |

## Ambiguities and what I decided

- **Modes.** "Interpret the request and act" → an agent decision (Interpret) with modes attention / triage / override. "What's ready for agents to pick up?" is read as the attention mode listing one bucket (`listOf: ready-for-agent`, path `ready-list`). An unreadable request fails at once (`failed`): no loop, since another try reads the same text.
- **Label mapping check placement**: the source places it nowhere; put right after Interpret, before every tracker step (patterns: "right before the first step that needs the value"). Decline → new end `unconfigured`.
- **Steps 1 and 2 merged** into one agent state (Assess): the recommendation is made only from step 1's codebase findings. Reading the item (step 1's first sentence) is its own state (Fetch) so the conflict check can run "before doing anything else" and the override shares it.
- **Verify runs** for a bug or a PR, not for an enhancement issue and not for `wontfix-implemented`. The verification is a report after the direction → a second form (Reconfirm) with the earlier answer as default.
- **"Grill (if needed)"**: decided by the maintainer in Direction/Reconfirm (`grill`, pre-filled from Assess's `needsGrilling`); never for a wontfix.
- **wontfix reasons** folded into the state choice: `wontfix-implemented`, `wontfix-rejected` (rejected bug vs enhancement by the category).
- **"Unusual" transition**: leaving `ready-for-agent`, `ready-for-human` or `wontfix` for another state. An unlabeled item going straight to any state is usual (it passes through needs-triage within the session). Judged after the last setter in each mode (MoveUsual after Reconfirm/NeedVerify; OverrideUsual before the override's plan). Reject in triage → Direction again with the reason; in override (no choice form, the choice came with the request) → `cancelled`.
- **Quick override "Confirm what you're about to do"**: read as a confirmation form (ConfirmPlan) showing role changes, comment, close; it also asks the category when the item has none ("exactly one category role"). An override posts a comment only for ready-for-agent with a brief, or a wontfix (the wontfix comment); other overrides change labels only (path `override-labels-only`).
- **AskBrief decline**: goes on without a brief (`briefAnswer: "declined"`), untested by a path.
- **needs-info and the reporter**: the reporter is out of the run; a `needs-info` outcome ends `applied`. A later run is the "resume": Fetch parses prior notes, Assess presents the updated picture, Draft does not re-ask answered questions (path `bug-needs-info`: "!Which export format").
- **Declines** (one path per place they lead): `cancelled` ← Direction (`attention-pick`); the other forms reaching `cancelled` (AskConflict, Reconfirm, FlagMove decline, FlagOverride decline, ConfirmPlan reject/decline) are listed here and untested; FlagOverride reject is tested (`override-unusual-rejected`). `shown` ← Pick; `unconfigured` ← AskLabels.
- **`failed`**: one path (`fetch-failed`, #99 not in the tracker). The other agent checks that fail at once (Interpret, ListQueue, Assess, Verify, Grill outputs out of format) lead to the same end and are untested. Every agent state's `timedOut` (leaf `timeout: 30m`) is routed to the root end and untested.
- **Disclaimer rule** (no honest input breaks it): the Draft stand-in drops it on #18 (once) and #19 (always); the real agent never did.
- **Post's check after the outside effect** fails at once (`notApplied`, `posted`/`posted.md` saying what the tracker holds); path `post-locked` (fake switch: #13 locked). Scripted paths check the stand-in's `posted`; only the real path checks the fake's log.
- **"When PRs are in scope"**: the fake has them in scope; the out-of-scope branch is in ListQueue's prompt only (untested). The collaborator filter is tested (`attention-shown`: `!#31`).
- **Glossary/ADR updates during grilling** go into the repository; the stand-in writes `none` under `## Glossary and ADR updates`; untested by a real agent.
- **Data the stand-ins key on**: item numbers (JUDGE table in `scripted/triage.ts`).
