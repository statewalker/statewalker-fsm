# RESULT: Triage skill → process `Triage`

Source: the `/triage` agent skill (`evals/scenarios/s3-triage-skill/source.md`). Library: `processes/Triage` (one process; composites `Attention`, `Assess`, `Override`; 22 leaves, 9 of them agent states). Mapping and goals: `MAPPING.md`.

## check.sh (scripted stand-ins): `logs/check/summary.txt`

```
validate: ok; build: ok
PASS       attention-none (shown)
PASS       attention-pick (readyForAgent)
PASS       conflict-declined (stopped)
PASS       conflict-resolved (needsTriage)
PASS       direction-declined (stopped)
PASS       grill-declined (stopped)
PASS       grill-two-rounds (readyForAgent)
PASS       grill-unchanged (readyForAgent)
PASS       item-missing (failed)
PASS       labels-declined (notConfigured)
PASS       labels-given (listed)
PASS       needs-info-retry (needsInfo)
PASS       override-brief (readyForAgent)
PASS       override-cancel (stopped)
PASS       override-declined (stopped)
PASS       override-missing (failed)
PASS       override-no-brief (readyForAgent)
PASS       override-unusual (needsInfo)
PASS       override-wontfix-incomplete (closed)
PASS       pr-ready-for-human (readyForHuman)
PASS       ready-list (listed)
PASS       request-unclear (failed)
PASS       unusual-approve (needsInfo)
PASS       unusual-declined (stopped)
PASS       unusual-reject (stopped)
PASS       weak-declined (stopped)
PASS       weak-keep (readyForHuman)
PASS       weak-reject (needsInfo)
PASS       wontfix-bug (closed)
PASS       wontfix-enhancement (closed)
PASS       wontfix-implemented (closed)
NOTE       (5 lines: `vars closed` / `vars stateRole` record the end's result on wontfix and weak-reject paths)
```

31/31 PASS, no AMBIGUOUS. Every end is reached: `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `closed` (3 wontfix reasons), `shown`, `listed`, `notConfigured`, `stopped` (from each of the 6 maintainer forms that can stop the run; reject and decline told apart by `unusualAnswer`, `weakAnswer`, `confirmAnswer`), `failed` (3 places: `Interpret`, `Assess/Gather`, `Override/Plan`). Loops: grill (2 rounds; unchanged answers twice; declined), the bounded `Apply` retry (disclaimer missing once on `needs-info-retry`, `weak-reject`, `weak-keep`: all #13), the asked-until-given `ConfirmOverride` (wontfix without a reason).

## Real agent (step 5b): `logs/check/summary-claude.txt`

`check.sh <work> claude real-pr-ready-for-human` → `PASS real-pr-ready-for-human (readyForHuman)`, 1 min 27 s. Path: "Let's look at #15" (an external PR) → Interpret → Gather → Recommend → Direction (answered bug / ready-for-human) → Verify → Apply.

What the files showed (`.home/real-pr-ready-for-human/runs/*/instances/root/data/`, not committed):
- `context.md`: all five sections; the diff read with `git diff main...pr-15`; "where I looked" for redundancy (src/, test/, every branch, tracker items 10–19); `.out-of-scope/themes.md` judged unrelated. The author is flagged as not a collaborator.
- `recommendation.md`: bug, ready-for-human, no grill, with reasoning and codebase summary, matching the stand-in's table.
- `verify.md`: verdict `confirmed`; checked out pr-15 in a scratch worktree, ran the suite (3/3), and also showed the new test fails on main's parser: more than the stand-in claims. The worktree was removed, `main` left clean.
- `comment.md` and the fake tracker's `items/15.json`: the comment starts with the disclaimer, holds a brief (goal, where, verification, acceptance, out of scope) and `## Why this needs a human` ("ready for a human to merge"); labels `type: bug`, `triage: ready-for-human`; the item stays open.
- No loop was taken by the real agent (the disclaimer rule held on the first attempt), so there is no rejection reason to quote. The real agent did not go another way than the stand-in.

Untested with the real agent: the grill loop (needs the `grilling` and `domain-modeling` skills, which this environment does not have), rejected-enhancement writing to `.out-of-scope/`.

## Runs it took

- validate: 4 (`logs/01`–`04-validate.txt`; #1 only P1 as step 2 asks; #2 valid; #3 after the engine rename; #4 after adding `confirmAnswer`), plus one inside each check.sh.
- check.sh: 3 scripted (30/31, 31/31, 31/31 again after merging the engine change to the send-back reason heading) + 1 with the real agent.

## Outside resources and their fakes

| Resource | Parameter | Fake |
| --- | --- | --- |
| issue tracker (items, labels, comments, close; config: PRs in scope, collaborators) | `tracker` | `fixtures/tracker`, written by `fixtures/setup.sh` from `processes/Triage/scripted/tracker.json` (items #10–#19) |
| the codebase (GLOSSARY.md, ADRs, `.out-of-scope/`, PR branches, tests) | `repo` | `fixtures/repo`, made a git repo by `setup.sh` (branches `main`, `pr-15`, `pr-19`); `sh test.sh` passes on main and pr-15 |
| label mapping (canonical role → tracker label) | `labels` | given in the paths; missing → `AskLabels` form with the `/setup-matt-pocock-skills` notice |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md (linked, not given) | `agentBriefGuide`, `outOfScopeGuide` (text, optional) | not given in any path; the `Apply` prompt holds a fallback structure |
| skills `grilling`, `domain-modeling` | — | named in the `GrillRound` prompt, `Skill` in its `agent.tools`; not installed here |

## Where the source was ambiguous, and what I decided

- **"Interpret the request and act"**: start parameter `request` + agent `Interpret` → four modes (attention, item, override, ready). A request matching none fails the run (`request-unclear`).
- **"flag transitions that look unusual"**: never defined. Unusual = moving an item already settled (ready-for-agent, ready-for-human, wontfix) to another state. Unlabeled → any state in one triage session counts as usual (the session does the needs-triage evaluation); needs-info → any state is usual (re-evaluation after the reporter replied).
- **The label mapping "should have been provided ... if not, tell the user to run /setup-matt-pocock-skills"**: a start parameter; missing → a form whose message (and a notice) says to run it; decline → end `notConfigured`.
- **"needs-info returns to needs-triage once the reporter replies"**: the run ends on `needsInfo`; the reply starts the next run, whose `Gather` reads the prior triage notes (item #16: `grill-two-rounds` checks "Yes, merge them." in `context.md`).
- **Verify for wontfix and needs-triage**: skipped (the source puts verification before grilling and the brief; a closed or untriaged item gets neither). It runs for needs-info, ready-for-agent, ready-for-human.
- **"insufficient detail (a strong needs-info signal)"**: when the maintainer chose a ready state, `ConfirmState` asks whether to keep it (approve) or move to needs-info (reject).
- **"Grill (if needed)"**: `Recommend` proposes `grill`; the maintainer confirms it in `Direction`. Each round is one agent visit plus one answers form; the agent decides when the request is in shape. Declining the answers stops the run (`stopped`): nothing is applied.
- **Quick override**: no grilling, no verification; `Plan` writes what will happen, `ConfirmOverride` confirms it (with the unusual-transition flag in its message), asks for an agent brief when the target is ready-for-agent, and asks why for a wontfix (asked until given).
- **A decline that fits no named end** (conflict, direction, unusual, weak, answers, override): end `stopped`, `stoppedAt` naming the form.
- **"Every comment ... must start with the disclaimer"**: checked by `Apply`'s trigger, with "exactly one category role and one state role", the needs-info template, the ready-for-human reason, closing a wontfix, and `.out-of-scope/` only for a rejected enhancement; a miss goes back to the agent, 3 tries, then `failed`. No honest input breaks the disclaimer rule: the stand-in takes this loop on item #13 only.
- **"Resolve a bare #42 to an issue or PR per the tracker config"**: the fake tracker numbers issues and PRs together (`items/<n>.json`, `kind`).
- **`disable-model-invocation: true`**: the source's own runtime; out of scope.

## Untested

- `failed` of `Buckets`, `ListReady`, `Recommend`, `Verify`, `GrillRound` (no honest fake input makes them fail; the same end is covered by `Interpret`, `Gather`, `Plan`), and `Apply` failing after three tries (the retry is tested once).
- No leaf `timeout` was set; an agent that hangs fails by the engine's agent timeout.
