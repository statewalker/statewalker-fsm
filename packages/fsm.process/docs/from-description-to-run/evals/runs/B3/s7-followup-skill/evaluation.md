# Evaluation: s7-followup-skill, run B3 (alternative B, the hybrid)

Evaluator with a fresh context. Every claim below was rerun on copies of the work folder: `eval/B3/s7-followup-skill/{a,b}` (scratchpad), with a frozen copy of the skill's scripts (`eval/B3/s7-followup-skill/scripts`) and `FSM_CLI=wt3/packages/fsm.process/scripts/cli.mjs`. The copies' `logs/check` from the session were moved aside (`logs/check.session`) before the reruns.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate` on a copy of `processes/`: `valid: Followup, Gate, Lane`, no warning. `cli build --home` printed the three hashes (Followup fa8eb7d0…, Gate 7f853afa…, Lane 2fc2df24…). `check.sh` (a and b): `validate: ok; build: ok`. |
| C2 | 3 | `check.sh a` and `check.sh b`: 14 PASS, 0 FAIL, exit 0 (`real-main` is agent-only). Every end and test of `expectations.md` has a passing path (table below). |
| C3 | 3 | Every stage, decision, person, wait and parallel group in the source is in `MAPPING.md` and the chart. The departures are reasoned: the gate placed in the lane (`MAPPING.md:58`), batches of seven (`MAPPING.md:60`). Nothing is invented beyond the routed `unconfigured` and `nothingToDo` ends, which are marked as assumed. |
| C4 | 2 | The right primitives are used: an ask (`NewBranch`), table decisions, spawned `Lane` children all at once, a `Gate` child per pull request, prompts with stand-ins and tools including `Write`, and results going up through `lanes/*.json` and `gates/*.json`. The faults: a responsibility overlap between `Gate/JudgeFindings` and `Followup/VersionVerdict`, which the real run exposed; `FileProblems` on small/low does a judgement duplicate check, and the real run filed a duplicate; `Gate` is flat. Details below. |
| C5 | 3 | Every description is an imperative ("Take the next issue in the lane's order."). Outcomes are checkable facts. Each event description states one fact ("The decision found an issue left in the lane."). `MAPPING.md` "Goals" (lines 116-134) traces every composite's outcome to its children. |
| C6 | 3 | Tables only: no trigger or handler code. The only imports are the fixed stand-in player's (`lib/standins.ts`, `scripted/*.json`). Spawn keys are fixed (`"lane-" + item.id`, `"gate-" + slug(item.ref)`, `"gate-" + item.id`). Loops are bounded: per item by `position < size(issues)`, passes by `pass < 3`, evidence asks at most 2, checks 3 calls. The one unbounded loop is the re-ask of a person (`NewBranch`). |
| C7 | 3 | a and b give the same end, the same routes (md5 of the sorted `route:` and `root.*` lines is equal for all 14 paths) and the same child counts (for example `releases-wait` `{"Lane":7,"Gate":11}` in both). Every final data file (`instances/*/data/*`, `shared/*`) is byte-identical in all 14 paths. |
| C8 | 3 | `LOG.md:577,597`: one validate by hand over the three turns, plus two send-backs from the reviewer (`metrics.json` `reviews: 3`, 2 `sentBack`), so 3 attempts in all. No dead end. The cost is high, though: 21 `check.sh --static` runs (the first turn went from 31 errors to 0 in 9 runs, `LOG.md:562`), 3585 s wall time, $11.28. |
| C9 | pass (with one check failing) | `check.sh a claude real-main` gave `run 0b2a2713…: ended (waitingOnHuman)`, the expected end. check.sh still prints `FAIL real-main (files fixtures/.server/log.jsonl: contains "npm publish")`; see below. |

Total C1 to C8: **23 / 24**.

## C2: the expected paths

| expectation | path | rerun |
| --- | --- | --- |
| end: all merged and released | `two-repositories`, `no-ticket`, `no-ticket-note` | `ended (resolved)` |
| end: some waiting on the human | `held-and-first-publish`, `releases-wait`, `branch-refused`, gen-waitingOnHuman-1..4 | `ended (waitingOnHuman)` |
| end: nothing to do | gen-nothingToDo-1, -2 | `ended (nothingToDo)` |
| at least two lanes at once | `two-repositories` (`children {"Lane":2,"Gate":5}`), `releases-wait` (7 lanes) | PASS |
| a lane with two or more issues in sequence | `two-repositories` root.1: `PickIssue -nextIssue-> WorkIssue … LandIssue -merged-> PickIssue -nextIssue-> WorkIssue …` | PASS |
| a critical finding fixed and re-verified | `two-repositories` root.1.1: `JudgeFindings -unproven-> ReviewChange … -reverify-> FixFindings -fixed-> AfterFix -nextPass-> ReviewChange … -mergeAsIs->` | PASS |
| the three-pass limit reached | `held-and-first-publish` root.2.1: two `reverify`/`nextPass` rounds, then `JudgeFindings -needsHuman-> HoldGate -held->` | PASS |
| a release with a brand-new package | `held-and-first-publish`: `VersionVerdict -firstPublish-> HoldRelease` | PASS |
| a 404 for an existing package | `releases-wait`: `VerifyPublish -trustMissing-> HoldRelease` | PASS |
| failures routed | routed in the chart (`WorkIssue/LandIssue … failed/checkFailed → HoldIssue`), proved by the static layer; **no path plays an agent failure** (`check.sh`: `unproved … IssueLoop/WorkIssue:failed, …`) | not run |

### Are the path checks worth anything?

- No `AMBIGUOUS` line in either rerun.
- The trial paths pin their distinguishing route steps: `releases-wait` pins `MergeVersion:versionRefused`, `VerifyPublish:trustMissing`, `VerifyPublish:notServed` and `VersionVerdict:versionHeld`.
- Some of the loops they claim are not pinned:
  - `held-and-first-publish` "shows three passes", but nothing checks `root.2.1` (no `visits` for `root.2.1/ReviewChange: 3`, no Gate route step). The pass limit could change without failing the path.
  - `two-repositories` claims the critical re-verification, but only checks that `shared/gates/acme-core-12.json` contains `"end":"cleared"`, which a gate with no finding passes too.
- `paths-needed` reports 23 of 65 crossings that no path checks (for example `Gate: var decision (JudgeFindings → AfterFix)`).
- The gen paths pin only their own route and `vars` (`gen-waitingOnHuman-1` pins `waiting`). That is sound, but they cover nothing past a lane's shortest end. `--paths`: "ends 3/4, decision branches 16/27"; `resolved` and every release branch are "not generated".

## C3: fidelity notes

- Collect: the open, claim and duplicate checks, `setAside` with a reason, and layer and order rules (`MAPPING.md:11-13`) meet the expectation.
- Parallel lanes: `RunLanes` spawns `Lane` for each entry of `vars.lanes`. Inside a lane the issues run in strict sequence by `PickIssue`/`position`.
- The gate is three agent states: reviewer, judge, fix. The verdict events are `mergeAsIs`, `mergeAfterFix`, `reverify` (pass < 3) and `needsHuman`. It is a child (`Gate`) spawned by the lane, and the choice is reasoned at `MAPPING.md:58`.
- Waiting on human stops the lane (`RecordHold -moreIssues-> NewBranch`), the other lanes go on, and the run does not fail. `branchFree` for a hold with no open pull request (`MAPPING.md:91`) is a sound reading of "A pull request left open blocks the branch".
- Release: per repository, in layer order, gated, merged, publish job awaited, `npm view`. First publish and 404 are branches to `HoldRelease`.
- Hand-off: `Tally` builds the table, findings fixed, issues filed and the waiting list. `AnyBlocked`/`FlagTicket` add `ready-for-human`, or a comment on a Wayfinder ticket.
- Outside systems: `fixtures/bin/gh` and `fixtures/bin/npm` are fakes, with `request`, `workspace`, `docs` and `skill` as start inputs. The fakes' documents are written from what the source says (`RESULT.md:228`).

## C4: hierarchy, tiers, context

The composites are real phases with one purpose each, and every one has a description, an outcome and declared `outputs`:
- `Followup/Preparation` ("Prepare the lanes…", outputs `lanes`, `setAside`, `unready`, `ticket`, `lane-brief.md`);
- `ReleaseVersions` (`released`, `releaseAt`, `problems`);
- `HandOff` (`report.md`);
- `Lane/IssueLoop` (`rows`, `laneProblems`);
- `Lane/VersionHandBack` (`release`, `laneProblems`).

Every output of `Preparation` is `required: false`, so its contract is weak. That is a consequence of the `nothingToDo`/`unconfigured` exits leaving from inside it. `Gate` is flat: its pass loop (`ReviewChange → JudgeFindings → FixFindings → AfterFix`) would be a natural `Passes` region, owning `pass`, `records` and `lastReviewed`.

Context flows from the ancestors, not from hand-written text. Quoted from the C9 run's prompt (`a/.home/real-main/runs/0b2a2713…/instances/root.2/jobs/agent.JudgeFindings.1.json`):

> ## Where this state sits
>
> - Part of the process Followup — Resolve a set of follow-up issues, usually spread over several repositories, one by one: claim, fix, gate, merge, release, hand off. Expected outcome: When the run reached its lanes, every issue is merged and closed, or waiting on the human with the exact steps; …
> - Started by its state Followup › ReleaseVersions › GateVersion — Run the merge gate on the version pull request like on any other, by a Gate child. …
>   - variable `releases` = [{… "packages":[{"name":"@acme/strkit","version":"0.1.1","published":false}], "mechanics":"… First publish: PUBLISHING.md: \"npm accepts no trusted publisher for a package it does not have, so the job would get a 404.\" …"}] — The version pull requests.

That same context caused the overlap. The judge sees `published: false` and the first-publish steps, and its prompt allows `needsHuman` for "a decision only the human can take" (`Gate/prompts/JudgeFindings.md:16`). In the real run it returned `needsHuman` on a clean diff ("The review found nothing wrong in the diff … **Do not merge yet.** … `@acme/strkit` is not on npm (E404)"). `VersionVerdict` tests the first publish only after a cleared gate (`firstPublish: parse(files["version-gate.json"]).end == "cleared" && …`), so the run took `versionHeld` instead of `firstPublish`. The comment then read "Waiting on human: the gate for this version pull request is not clear…" instead of the source's "Waiting on human: first publish of <package>". The shell's own trial took `firstPublish`, so the route depends on the agent's mood.

Agent states, with tier and effort (all their own; root `normal`/`medium`; no `agent.model`):

| state | tier / effort | fit |
| --- | --- | --- |
| Followup/Collect | normal / medium | ok (checks and ordering by rules) |
| Followup/Prepare | normal / medium | ok (could be small) |
| Followup/WriteBrief | normal / medium | ok |
| Followup/ClaimIssues | small / low | ok |
| Followup/MergeVersion | small / low | ok |
| Followup/VerifyPublish | normal / medium | ok |
| Followup/HoldRelease | small / low | ok |
| Followup/FileProblems | small / low | **too low**: the duplicate check is a judgement. The real run filed acme/strkit#6 "truncate can cut an emoji in half…" and #7 "truncate can split a surrogate pair…", the same bug (`world/.server/log.jsonl`). |
| Followup/Checkpoint | small / low | ok |
| Followup/JudgeNote | normal / medium | ok |
| Followup/WriteNote | normal / medium | ok |
| Followup/FlagTicket | small / low | ok |
| Lane/WorkIssue | big / high | ok (code across files) |
| Lane/LandIssue | small / low | ok |
| Lane/HoldIssue | small / low | ok |
| Lane/HandBackVersion | small / low | ok |
| Gate/NameRisk | normal / medium | ok |
| Gate/ReviewChange | big / high | ok (adversarial review) |
| Gate/JudgeFindings | big / high | high for judging against a rubric (normal/medium fits); not a fault |
| Gate/FixFindings | big / high | ok |

## C9: the real agent

- Run: `check.sh a claude real-main` (stdin kept open). It ended `ended (waitingOnHuman)`, the path's `expect`.
- Route: `… GateVersion -versionGated-> VersionVerdict -versionHeld-> HoldRelease … FileProblems -problemsFiled-> … FlagTicket -flagged-> Report -waitingOnHuman`. Children: root.1 Lane (issue #3 fixed, gated `mergeAsIs`, merged, version PR handed back); root.2 Gate (`needsHuman`).
- The fake tracker log shows:
  - the claim (`acme/strkit 3 comment Claim: claude/followup-100`);
  - the pull request;
  - the record;
  - `pr merge 732eb1f…`;
  - the Waiting-on-human comment on #5;
  - 4 issues filed;
  - `acme/hub 100 comment Progress:`;
  - `acme/hub 100 label ready-for-human`.
- `report.md` leads with "# Waiting on you". Its steps are exact and correct: it even found that the `npm trust` command in the fake's `PUBLISHING.md` lacks `--allow-publish`.
- The only failing check is `files fixtures/.server/log.jsonl: contains "npm publish"`. The line is `npm publish --dry-run --access public`, run by the version gate's reviewer (`root.2/jobs/agent.ReviewChange.1.json`) in its own scratch clone while probing the release path, which the source asks for ("try to break it: … the release path"). The fake refuses it and nothing is published.
  - The check `"!npm publish"` (`paths/real-main.json`) is too strict: a dry run is not a publish.
  - The shell's trial failed on the same line (`RESULT.md:510`), so the hybrid reported `unverified` for a library whose real run ends correctly.
- `not run by a real agent here: FixFindings HoldIssue MergeVersion VerifyPublish WriteNote`.

## Expert answers

There were none: 0 question rounds (`metrics.json` `questionRounds: 0`, no `r<n>-form.md`). `RESULT.md` "Questions: None asked", with 11 decisions made from the source (`RESULT.md:230-246`), all of which are reasonable readings.

## Findings

| target | severity | finding | fix |
| --- | --- | --- | --- |
| skill | high | The path generator walks a spawned child to its shortest end, so no generated path reaches `resolved` or any release branch ("ends 3/4, decision branches 16/27"; 12 "not generated … the simulated data takes noneLeft"). `LOG.md:19`: "FRICTION: the generator walks a spawned child to its shortest end, so an end that needs a child's long route is never generated: trial paths written." | `scripts/static.mjs` (`--paths`): when a parent decision branch is uncovered, generate child stand-in rows for a child end whose published data takes that branch (here `Lane` → `LandIssue:merged` → `HandBackVersion:versionReady`). Until then, `references/testing.md` should say that trial paths must cover what the generator lists as "not generated". |
| skill | medium | Trial paths claim loops in a child that their checks do not pin. `held-and-first-publish` "three passes" has no check on `root.2.1`, and `two-repositories` "critical fix re-verified" only checks `"end":"cleared"`. check.sh flags no such gap. `LOG.md:20`: "FRICTION: a path's `forms` key for a child's form is `root.2/branch#1`; testing.md gives only the root's form." | `references/testing.md`: document child-instance keys (`root.N.M/State` in `route`/`visits`, `root.N/form#k` in `forms`) with an example, and require a `visits` check for every loop a path claims (`"root.2.1/ReviewChange": 3`). `scripts/trace.mjs`/`check.sh`: a hint when a path's child traces contain a loop and the path has no check on that instance. |
| skill | medium | A child process reused by two parents (`Gate` for issue and version pull requests) made a decision that belongs to the caller. In the real run, `JudgeFindings` returned `needsHuman` for a first publish, so `VersionVerdict` took `versionHeld`, not `firstPublish`, and the source's comment "Waiting on human: first publish of <package>" was lost. | `references/agents.md` (or `chart.md`, on children): when a child is spawned by more than one parent, or a parent decides on its result, the child's prompts must name the decisions it does not take ("a first publish or a missing trusted publisher is not a finding: the caller handles it"). Alternatively the caller tests its own condition before the child's verdict (`firstPublish` before `versionHeld`, whatever the gate said). |
| skill | medium | Negative file checks on a fake's log catch harmless probes. `"!npm publish"` failed both real runs on `npm publish --dry-run`. | `references/testing.md` (real-agent paths): a negative check must match the effect only (`"!npm publish --access public\n"` with no `--dry-run`, or a fake that logs dry runs as `npm publish(dry)`). Dry-run the real path's checks against what a careful agent may legitimately run. |
| skill | low | Tier guidance does not cover duplicate checks. `FileProblems` on small/low filed the same surrogate-pair bug twice (#6, #7) in the real run. | `references/agents.md` tier table: "a duplicate check against existing issues, or a judgement of 'the same problem', is normal/medium, not copying". |
| skill | low | `LOG.md:15`: "FRICTION: tables.md lets a rule `set` variables, chart.md asks every write to be declared as an output, and A2 refuses it on an agent state." `LOG.md:33`: "FRICTION: agents.md says a state fails when a required output is unwritten, but tables.md's example (`proposal.md`) declares the file required and tests it in the rule." | `references/tables.md`: say where a rule-set cell on an agent state is declared (the enclosing composite's `cells`), and make the `proposal.md` example `"required": false` with an `in files` test, matching agents.md. |
| engine | low | On a fresh work folder (no `logs/check/*.trace.json` yet), the default `check.sh` computes `branches:` before the paths run and prints 14 false `BRANCH … no path takes this decision branch` lines (rerun a: "24 decision branches, 10 taken"). The next run, with traces present, prints "24 taken". | `scripts/check.sh`: compute the branch coverage after the paths have run (or from this run's traces only), or label it "from the previous run's traces". |
| scenario | low | "Failures (an agent failing, a child failing) are routed" does not say whether a path must play a failure. This session proved the routes statically and ran none. | `expectations.md`: say "routed (static proof suffices)" or add "a path where an agent fails" to the Tests list. |

## The hybrid: changes that would have raised the score

1. **Shell/Trial routing** (`alternatives/B-hybrid/processes/Hybrid/process.fsm.json`, Trial's events and rounds guard; `prompts/Trial.md`). The two reviewer send-backs used up `maxRounds: 2`, so the trial's failure never went back to the design session, and the run ended `unverified` (`metrics.json` `"end": "unverified"`). Reserve one round for the trial. Have `Trial` classify a FAIL as wrong end, not ended, or check mismatch only, and send a check mismatch back with the offending line even when the rounds are used up.
2. **Design prompt** (`alternatives/B-hybrid/processes/Hybrid/prompts/Design.md`):
   - require a child-instance `visits`/`route` check for each loop a trial path claims;
   - require negative checks on fake logs to match effects only (exclude `--dry-run`);
   - for a child spawned by two parents, require the prompts to say which decisions belong to the caller.
   The first point would have pinned the three-pass and re-verify paths. The last two would have made C9 PASS and kept the `firstPublish` route.
3. **Verify prompt and code check** (`alternatives/B-hybrid/processes/Hybrid/prompts/Verify.md`, `prompts/Check.md`). The reviewer passed paths whose claimed loops are unchecked. Have Verify compare each trial path's claims in `RESULT.md` with its checks, and read `paths-needed`'s unchecked crossings. Have Check include check.sh's `paths-needed`/`unproved` lines in its summary to the reviewer, so path quality is reviewed and not only coverage.
