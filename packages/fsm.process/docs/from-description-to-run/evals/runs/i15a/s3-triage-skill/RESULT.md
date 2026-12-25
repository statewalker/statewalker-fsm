# RESULT: Triage skill → `IssueTriage`

## Scripted run (`logs/check/summary.txt`)

```
PASS       assess-bound (checkFailed)
PASS       assess-failed (failed)
PASS       assess-retry (applied)
PASS       attention-none (shown)
PASS       attention-pick (applied)
PASS       conflict (applied)
PASS       direction-declined (cancelled)
PASS       draft-bound (checkFailed)
PASS       draft-retry (applied)
PASS       labels-declined (unconfigured)
PASS       labels-missing (shown)
PASS       needs-triage (applied)
PASS       override-brief (applied)
PASS       override-nobrief (applied)
PASS       override-unusual-stop (cancelled)
PASS       post-failed (postFailed)
PASS       triage-agent (applied)
PASS       triage-grill (applied)
PASS       triage-insufficient (applied)
PASS       triage-keep (applied)
PASS       unclear (unclear)
PASS       unusual-approve (applied)
PASS       unusual-reject-twice (applied)
PASS       wontfix-implemented (applied)
PASS       wontfix-rejected-bug (applied)
PASS       wontfix-rejected-enhancement (applied)
```

26/26 PASS, no AMBIGUOUS (the first run had one AMBIGUOUS: triage-insufficient vs assess-retry, fixed by pinning `visits.Assess: 1` and `vars.itemNo`).

## Real agent (`logs/check/summary-claude-real-triage-agent.txt`)

```
PASS       real-triage-agent (applied)
  agent    agent.Assess.1.json: claude
  agent    agent.Draft.1.json: claude
  agent    agent.Interpret.1.json: claude
  agent    agent.Post.1.json: claude
  agent    agent.Verify.1.json: claude
  not run by a real agent here: Grill List
```

Path `real-triage-agent` ("Let's look at #1", maintainer directs bug / ready-for-agent): Interpret → Labels → Mode → Roles → Route → Assess → Direction → Unusual → NeedVerify → Verify → NeedGrill → Ready → Compose → Draft → Post → Applied, end `applied`. It took no loop (the main chain; every agent loop here guards a rule no honest input breaks, so they stay stand-in only).

What the files showed (read against MAPPING.md's outcomes):
- `assessment.md`: all six sections; Redundancy lists every file it read; it found the comment in `src/cart.js`, the glossary term and ADR 0001, and spotted that PR #4 edits the same `return` (the stand-in does not model overlaps).
- `verify.md`: ran the reporter's step plus three more commands; `verification: confirmed`, `codePath: src/cart.js:total`. It ran in the repo folder, not `scratch/` (the prompt asks for `scratch/` only for a PR); the repo was unchanged afterwards.
- `comment.md`: disclaimer line, `## Agent Brief` with Problem / Verified / Decisions / Acceptance criteria / Out of scope, following the fake `AGENT-BRIEF.md`. Richer than the stand-in's.
- Fake tracker: `log.jsonl` has one `label` (add `type: bug`, `status: ready-for-agent`) and one `comment` with the brief; no `close`. `items/1.json` carries both labels and the comment.
- Differences from the stand-in: content only (richer), no route difference. Shown to the maintainer: nothing of the fake mechanics leaked (the `direction` form showed `assessment.md`).
- The agent noticed that the fake repo's `test/cart.test.js` fails on its own main (line 4 expects rounding, which PR #4 adds). That is my fake breaking testing.md's "run each check until it passes on its own main": I made the test fail on purpose so PR #4 could fix it, and did not note it before. It changed nothing in the route.

Not run by a real agent: `List`, `Grill` (neither changes an outside system; Post, the only one that does, ran for real). `Grill`'s use of the Skill tool and the `ask` rounds are untested with a real agent.

## Counts

- `validate` runs: 3 by hand (logs/01–03), plus one inside each check.sh run (4): 7 in all; the chart validated on the 2nd try (P5 on an input glob), the code on the 1st.
- `check.sh` runs: 4 (2 full scripted, 1 scripted real-*, 1 claude).

## Outside resources and their fakes

| Resource | Parameter | Fake |
| --- | --- | --- |
| Issue tracker + tracker config (PRs in scope, collaborators) | `tracker` | `fixtures/tracker/` built by `fixtures/setup.sh` from `processes/IssueTriage/scripted/tracker.json` (12 items); CLI `fixtures/bin/tracker` (list/view/label/comment/close, log `tracker/log.jsonl`); switch `.server/server.json` (`rejectComments: [10]`, outside the agent's folder) |
| Codebase with glossary, ADRs, `.out-of-scope/` | `repo` | `fixtures/repo/` (cart.js with the discount bug, checkout.js crash, export.js already-implemented CSV, custom-themes.md rejection) |
| Label mapping ("should have been provided") | `labelBug` … `labelWontfix` | strings `type: bug`, `status: needs-triage`, … in each path |
| AGENT-BRIEF.md (linked, lacked) | `agentBriefGuide` | `fixtures/docs/AGENT-BRIEF.md`, written from the source's words ("durable agent briefs") |
| OUT-OF-SCOPE.md (linked, lacked) | `outOfScopeGuide` | `fixtures/docs/OUT-OF-SCOPE.md`, from the source's words ("for rejected requests, not built ones") |
| Skills "grilling", "domain-modeling" | named by Grill's prompt (`Skill` tool) | none: the prompt says how to grill without them |
| Project issue-tracker config "who counts as external" | inside `tracker/config.json` | `collaborators: [maint, erin]` |

## Ambiguities and decisions

- A1 **Mode router.** The source's natural-language invocation is an agent decision (`Interpret`) with three modes, from the three sections. (note)
- A2 **Requests the source does not cover.** "What's ready for agents to pick up?" is one of the source's examples, but no section says what to do with it. I did not add a fourth mode: `Interpret` returns `unclear` (end `unclear`, a pattern-added end), and the `unclear` path uses exactly this request. A gap in the conversion, recorded here.
- A3 **"Unusual" transitions** read as: moving an item out of a settled state (ready-for-agent, ready-for-human, wontfix) to another state. Moves from none, needs-triage or needs-info are usual. (note)
- A4 **The unusual-move gate in override mode** is the `Confirm` form's message ("This move looks unusual …"), not a second approval: the override already confirms before acting, and its stop goes to `cancelled`. Pinned by `override-unusual-stop`. (note)
- A5 **Reconsider after verification.** The source calls insufficient detail "a strong needs-info signal" but says no one acts on it; I added a `Reconsider` choice (needs-info / keep). A decline keeps the state, with `reconsider: "declined"` (a form the work can do without). Reconsider only ever sets needs-info, which the gate already allowed from the current state, so there is no second gate after it. (note)
- A6 A verification that **failed** (the claim does not hold) has no route of its own: it goes into `verify.md` and the brief; the maintainer already chose the state. (note)
- A7 **Conflicting state roles** are checked right after the item is known (after Interpret, or after Pick), before any other work. (note)
- A8 **Steps 1 and 2** (gather, recommend) are one agent (`Assess`), and the recommendation is a section of `assessment.md`, which the `Direction` form shows. (note)
- A9 **Override posts no comment** except the agent brief when asked (and only for ready-for-agent); an override to wontfix closes without a comment or an out-of-scope entry. The source says "Confirm what you're about to do (role changes, comment, close)" without saying which comment an override posts. (note)
- A10 **The Direction form** is the maintainer's "direction": category and state (defaults: the recommendation), plus a free note that Draft and Grill read. (note)
- A11 **Grill** runs only when Assess set `needsGrilling` and the state is needs-info or a ready state; the maintainer answers through the agent's `ask` tool. (note)
- A12 **Outside systems:** Post acts on the tracker with the fake CLI (Bash); Draft writes what will be sent (`comment.md`, `out-of-scope-entry.md`), which Post sends, so every post is checked first. The out-of-scope entry goes to the repo at `outOfScopePath` through Post (an input may not be a glob, P5).
- A13 **Declines:** labels form → `unconfigured` (the notice pattern); pick → `shown`; roles, direction, confirm → `cancelled` (one new end that does nothing outside); approveMove → read as a reject (back to Direction); reconsider → kept. Paths: `labels-declined`, `labels-missing` (pick decline → shown), `direction-declined` (one for every decline ending on `cancelled`; the roles and confirm declines are untested and reach the same end). (note)
- A14 **Cast assumptions:** `tracker` as a role in Post (assumed); the reporter is out of the run (needs-info ends the run; the reply starts a new triage). (assumed)
- A15 **Label strings** given by 7 parameters (patterns "values named together"); missing any one opens `AskLabels` with the notice "run /setup-matt-pocock-skills".

## Notes the references ask for

- Bounded loops (no person): `Assess` and `Draft` retry with `state:visit`, `checkFailed` on the 3rd failure (paths `assess-retry`, `assess-bound`, `draft-retry`, `draft-bound`). The wrong-once keys are test keys in `judgments.json` (#11 once, #12 always) and the maintainer's note ("keep it short", "plain text only"), which a real agent reads too.
- The `List`, `Interpret`, `Verify`, `Grill` checks fail at once (`failed`) instead of sending the work back: untested (no path makes them fail), a deviation from patterns.md chosen to keep the path count bounded (LOG.md FRICTION).
- A check after an outside effect: `Post` fails at once to `postFailed` with `posted` (path `post-failed`, switch `rejectComments: [10]`).
- `failed`: `assess-failed` (`repo: $FIXTURES/missing`, the stand-in throws). Other `failed` and every `timedOut` route: untested.
- Rules no trigger checks (untested beyond the prompt): "oldest first", "report where you looked", "questions specific and actionable" (only the literal "please provide more info" is refused), "don't re-ask resolved questions", "external PRs only" (pinned by `attention-none` with `!#5 Refactor` for the stand-in only).
- Untested: the Reconsider decline, the AskRoles and Confirm declines, the List/Grill real agents, `Grill` with the real Skill tool.
