# RESULT — Follow-up (s7-followup-skill)

Library: `processes/Followup` (root: the coordinating session) and `processes/Lane` (a child per repository and round, with the shared `Gate` composite). Mapping: `MAPPING.md`. Paths: `paths/`. Fakes: `fixtures/`.

## Runs

- Scripted: `logs/check/summary.txt` — 13 of 13 paths PASS, no `AMBIGUOUS`, no `MAPPING.md lacks`.
- Real agent: `logs/check/summary-claude-real-main.txt` (run #2); run #1 is kept in `logs/check/real-main.prev.txt` and `logs/06-check-claude-real-main.txt`. See "The real agent" below.
- Counts: 3 standalone `validate` runs (logs/01–03) plus the one inside each of 5 `check.sh` runs (2 scripted full runs, 1 scripted dry run of real-main, 2 real-agent runs of real-main).

| path | end | shows |
| --- | --- | --- |
| `two-lanes` | `handedOff` | two lanes of two layers; set-asides (closed, live claim, duplicate); the bug-builds-on-feature order; a CI flake filed; a fail-open finding judged too low once (Judge wrong-once) then high and fixed riding along; a reproduce request; an out-of-scope finding filed by the judge; Fix wrong-once (no failing-test commit); the higher layer's release waiting for the lower one (`AwaitLower`, checked by hand with `inspect --history`); both releases; no label, no note |
| `reverify-hold` | `handedOff` | the gate's re-verify loop twice and its bound (three passes → `passesSpent` → `Park`); the lane blocked by its open PR; `NewBranch` unusable twice (same branch), then usable; round 2 of the lane on the new branch, merged and released; label `ready-for-human` |
| `branch-declined` | `handedOff` | the human declines `NewBranch`; a Wayfinder root ticket: Waiting on human comment, no label; the handoff note with its four parts |
| `trust-lower` | `handedOff` | Collect wrong-once (lanes not in layer order); a 404 on an existing package (`trustMissing`); the higher layer held (`lowerNotReleased`); a note |
| `first-publish` | `handedOff` | a request given as a list (no root ticket: no checkpoint, no label); a brand-new package (`firstPublishNeeded`, version PR left open) |
| `nothing` | `nothingToDo` | every issue set aside |
| `fix-fails` | `handedOff` | a lane agent failing (`Fix:failed` → `Stopped`): the lane ends `notDone`, the handoff lists it |
| `collect-failed` | `failed` | the root ticket does not exist: `Collect` fails (root `failed` end, shared by Claim, Prepare and Handoff failures) |
| `collect-bound` | `checkFailed` | Collect's check bound (3) |
| `claim-bound` | `checkFailed` | Claim's record bound (2): a locked issue refuses the claim |
| `prepare-bound` | `checkFailed` | Prepare's check bound (3): a repository without PUBLISHING.md or a release workflow |
| `handoff-bound` | `checkFailed` | Handoff's record bound (2): a locked root ticket refuses the checkpoint |
| `lane-bounds` | `handedOff` | seven lanes, one per lane bound: Fix (3, CI pending), Judge (3), Land (2), Park (2), Publish (2, npm not serving), Review (3), VersionPr (3, CI pending); a seven-item Waiting on human list |
| `real-main` | `handedOff` | real agent (see below) |

## Outside resources and their fakes

| resource | fake |
| --- | --- |
| tracker + git host (issues, comments, labels, claims, pull requests, CI checks, squash merges with `--match-head-commit`, the host's "Version Packages" pull request, the release workflow) | `fixtures/bin/gh` → `fixtures/.server/gh.mjs`, state `.server/state.json` built by `setup.sh` from `processes/Followup/scripted/tracker.json` (the stand-ins' copy), every call in `.server/log.jsonl`; refuses a command naming no repository (`-R`); CI runs the repository's own `node --test` on the head |
| repositories | bare origins `fixtures/origins/acme/{demo,root}.git` built by `setup.sh` from `.server/seed/` with fixed dates (only the real path's repositories are git repositories; scripted paths do not touch them) |
| npm registry | `fixtures/bin/npm` → `.server/npm.mjs` (`npm view`; any other npm command runs the real npm); `acme/net` has no trusted publisher (404 on publish) |
| linked documents | `fixtures/project/` (start parameter `docs`): `docs/process/{README,merging,prevention,handoffs}.md`, `docs/agents/issue-tracker.md`, `docs/projects.md` (written by `setup.sh` from the same JSON), `skill/LANE-BRIEF.md`, `skill/REVIEWER-BRIEF.md` — short fakes written from what the source says of them |

## Ambiguities and decisions

- **Runtime splits, out of scope**: the gate run by the session "because lanes have no Agent tool" (modelled inside `Lane` as `Gate`, roles kept: reviewer, coordinator); batches of about seven issues (input cut to fit a context); the lane brief written to the scratchpad (the prompts are the brief); background until-loops, ports, process hygiene (the agents' own work).
- **Lanes at once vs lower layers first** (conflict): lanes start together and merge on their own; a higher layer's release waits in `AwaitLower` for every lower layer's release fact (`shared released/<slug>--r<round>--{ok,failed}.json`, written on every lane exit). A lower lane ending without a release holds the higher one as Waiting on human (`lowerNotReleased`); it is not restarted in a later round.
- **Bugs before features vs builds-on first** (conflict): builds-on first (the more specific rule, and the only order that builds), then bugs before features, then number.
- **Wayfinder vs `ready-for-human`** (conflict): the Wayfinder rule wins (more specific).
- **"at most three passes"**: three reviews of one pull request in all; a reproduce request counts as a pass; at the third, a re-verify or reproduce decision becomes `passesSpent` → Waiting on human.
- **Effect states** (Claim, Land, Park, Publish, Handoff) send their record back once (outside.md), so their bound is 2; checks without effect (Collect, Prepare, Fix, Review, Judge, VersionPr) are bounded at 3.
- **The branch question**: "Ask the human for another branch name" is asked by the coordinator after the join (children.md: the worker hands back, the coordinator asks), one form for every blocked lane; the rest of each lane runs as a new round of children. A decline lists the rest as Waiting on human.
- **Who merges**: issue pull requests, the lane (`Land`); the version pull request, the coordinator (`Publish`).
- **`nothingToDo`**: an end the source does not name (assumed), for a collection with no lane.
- **Assumed senders**: `Gather`'s `blocked`/`gathered` (the coordinator's decision), `NewBranch`'s `unusable` (the coordinator's check).
- **A request given as a list**: no root ticket, so no checkpoint, link comment or label; the report only (assumed).
- **A lane agent's failure** ends the lane `notDone` through `Stopped` (children.md 6: the other lanes already changed the repositories); `childFailed` stays for crashes.
- **The handoff note**: written only when the issues cannot hold what is left; the fake `handoffs.md` says two or more Waiting on human items or cross-repository work, and the stand-in writes one from two items.
- **Linked documents** the steps work from are the start parameter `docs`, with short fakes; `PUBLISHING.md` / `ci.yml` live in each repository.

## Untested or listed

- `childFailed` of `Lanes`: every agent failure in a lane is routed to `Stopped`, so only a crash reaches it (untested).
- Wrong-once paths exist for Collect (`trust-lower`), Judge (`two-lanes`), Fix (`two-lanes`); the other checks (Claim, Prepare, Review, Land, Park, VersionPr, Publish, Handoff) are shown by their bound paths only (agents.md: over three checks, three wrong-once paths).
- `failed` of Claim, Prepare, Handoff and of every lane agent other than Fix lead to the same places as the paths shown (`collect-failed`, `fix-fails`); no own path.
- The stand-ins' loops on `lane-bounds` (a reviewer returning malformed findings, a judge's invalid decision, a tracker refusing a comment) guard rules no honest input breaks: untested by the real agent.

## The real agent (step 5b)

Path `paths/real-main.json`: root ticket `acme/root#20` → `acme/demo#1` (a real bug in the fake repository: `parseRange("5-2")` is accepted) and `acme/demo#2` (closed). Expected `handedOff` through `Publish:released`. Two runs (`check.sh <work> claude real-main`), every agent state played by `claude` except `Publish`.

**Run #1** (`logs/check/real-main.prev.txt`, `logs/06-check-claude-real-main.txt`): ended `handedOff`, FAIL on the route.
- Collect set `acme/demo#2` aside (closed); Claim posted `Claimed by session claude/followup`; Prepare read PUBLISHING.md and the workflows.
- Fix: a failing-test commit first, then the fix, PR #3, CI green — the outcome held.
- Review found a fail-open (bounds above 2^53 compared after a lossy `Number`) and judged it out of scope; the Judge overruled (in scope, high, fails open → rides along) and Land added a BigInt fix with its own failing test first, posted the gate record, merged with `--match-head-commit`; the issue closed. Rubric behaviour as the source asks.
- Judge loop taken: the check sent back a merge because a finding was marked off the production path → `reproduce` → the reviewer ran the release steps against a throwaway registry → merge.
- On the version PR the judge decided **Waiting on human**: the fake's `release.yml` published on every push without changesets, contradicting its own PUBLISHING.md, and `package.json` had no `repository` field (npm trusted publishing needs it). Those were defects of the fake, which I fixed.

**Run #2** (`logs/check/real-main.txt`, `logs/07-check-claude-real-main.txt`): ended `handedOff`, FAIL on the route again (`Publish:released` not reached; progress.md says "not released"; report.md leads with a Waiting on human item).
- Same main chain through Fix → Review → Judge (merge) → Land → VersionPr; the out-of-scope precision issue was filed as a new issue (`gh issue create`), not ridden along.
- Version PR: Review → Judge (check: off-path evidence → revise) → `reproduce` → Review → Judge **waitingOnHuman**, then Park commented `Waiting on human:` on the version PR #6 with numbered steps; Handoff posted the Progress checkpoint and labelled `acme/root#20` `ready-for-human`. Every outcome of the states it went through held; the fake's log shows each effect (claim, PR, record, merge, issues filed, comments, label).
- Why it went another way: the reviewer, told to try to break the release path, reproduced it and found what a fake release pipeline cannot answer: `npm ci` with no `package-lock.json` committed, a workflow run whose log is one line, the Version Packages commit made by `release-bot`, and Node 22's bundled npm lacking the trusted-publisher login. The judge's verdict ("only a person with the Actions UI can settle this") follows the source's rubric; it is a correct Waiting on human for that evidence. A fake of the release workflow faithful enough for an adversarial reviewer is out of reach here, so `Publish` stays **untested by a real agent** (scripted only: `two-lanes`, `trust-lower`, `first-publish`, `lane-bounds`).
- Where it differed from the stand-ins: the stand-ins never mark a release-path finding, never send the version PR to Waiting on human, and file nothing on the version PR; the real judge filed two release issues (`acme/demo#4`, `#7`) and left the version PR open.
