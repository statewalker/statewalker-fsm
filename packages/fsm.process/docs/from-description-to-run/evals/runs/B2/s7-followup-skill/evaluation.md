# Evaluation: B2 / s7-followup-skill

Evaluator: fresh context. Everything below was rerun on copies in `/tmp/claude-0/s/447329204693/scratchpad/eval/B2/s7-followup-skill/` (`a`, `b`, `c` for the real agent, `d` = `a` without the generated path), with a frozen copy of the skill's scripts (`…/scripts`) and `FSM_CLI=…/wt/packages/fsm.process/scripts/cli.mjs`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate`: `valid: Followup, Gate, Lane, Release`, no warning (`a/logs/check/validate.txt`); `validate --strict` the same; `build` prints the four digests (`a/logs/check/build.txt`). |
| C2 | 2 | The default `check.sh a` stops before any path: `LAYERS FAILED: a route or rule finding above (ROUTE/RULE lines); the paths did not run` (RULE GAP / SET FAILS on Gather, NextLayer, Releases, Summarise, Gate/Decide, Lane/Next, StopLane, ReadVerdict…; `a-check.txt`). With `CHECK_LAYERS=0`, as the session and the shell ran them: the 9 trial paths PASS on both copies; `FAIL gen-checkFailed (expected checkFailed, got failed)` on both (route `Collect -collected-> Claim -failed-> (end)`: its stand-in rows were dropped when the session rewrote `standins.json`, LOG.md "Rewriting scripted/standins.json dropped the rows…"). Every end and test of expectations.md is covered by a passing path (below), but the only generated path fails, the default check does not run, and the root's `checkFailed` end has no passing path. |
| C3 | 2 | MAPPING.md maps every step of the source, including the batches (modelled: `Lane/Next` `nextBatch`, `batchSize` 7), the first-publish and 404 branches, the gate's three rubric rules (`Gate/Judge` prompt), Wayfinder (`UpdateTicket`). The gate-in-the-lane choice is reasoned (MAPPING "Sentences moved or left out", row 1), as expectations.md allows. One point off: `Lane/AskBranch` asks the human inside the lane, so the root's `Lanes` join (`children.all(c, c.status == "done")`) and with it every release and the hand-off wait on that answer; the source has the lane hand back and the coordinator go on ("The lane then stops for that repository and hands back"). The invented content of `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` and the hub docs is confined to `fixtures/` and stated as such in RESULT.md ("their details … are invented"): no invention in the library. |
| C4 | 2 | People: `AskBranch` (`asks.branch`, a form). Data decisions are table rules (`Next`, `Decide`, `NextLayer`, `NewPackages`, `TicketLeft`, `ReadVerdict`). Lanes, gates and releases are spawned children (`Lanes` `forEach: vars.work`; `Lane/Gate` and `Release/Gate` spawn `Gate`; `Releases` per layer); results come back through `shared` files (`lanes/<id>.json`, `gates/<id>.json`, `releases/<id>.json`). Agents have tools, `Write` where they write files (`Brief`, `WriteNote`, `Review`); outside systems are fakes (`fixtures/bin/gh`, `fixtures/bin/npm`, bare origins). Waits for the publish job are an agent with a long timeout (the source's until-loop), acceptable. Hierarchy: each process is one flat composite (Followup 15 leaves, Lane 15, Gate 9, Release 10): no phase composites (Collect/Claim, Lanes, Releases, Hand-off would be natural); only the root declares `outputs`; Lane, Gate, Release return through shared writes, not declared outputs. Tiers: see the list; Collect and Judge are over-tiered. |
| C5 | 2 | Descriptions are mostly imperatives ("Claim each issue of the lanes…", "Run the merge gate on one pull request…"); `Gate/ApplyFixes` is not ("The lane applies each fix…"). Outcomes of the work states are checkable ("progressUrl is the posted comment, its text progress.md"), but the decision states' outcomes are not facts: `NextLayer` "The route follows toRelease and the layers in unreleased.", `Decide` "The route follows decision, outOfScope and pass against passLimit.", likewise `TicketLeft`, `NewPackages`. Event descriptions name one fact ("The coordinator claimed the lanes' issues."). MAPPING "Goals" ties each composite's outcome to its children. |
| C6 | 2 | No trigger code: every leaf is a table; the only imports are the stand-in player (`scripted/index.ts`: `import { play } from "../lib/standins.ts"`). Loops bounded: `Decide` `outOfPasses` at `params.passLimit`, `rounds` on every agent, the list loops. Fixed spawn keys (`"lane-" + slug(item.repo)`). The pass counter is a table `set` (`"pass": "int(vars.pass) + 1"` on `fixedForReview`), bounded. One point off: rules read optional agent outputs bare — `Claim` `claimed`: `size(outputs.taken.filter(...))` with `taken` `required: false`; the real run failed on exactly this ("claimed: No such key: taken"). 20 SET FAILS warnings remain in `--static`. |
| C7 | 3 | Copies `a` and `b`: the same PASS/FAIL line for all 10 paths, the same `route:` and `children:` per path (scripted diff over `logs/check/*.txt`), and the same `report.md` for `plain`, `gate-verdicts`, `release-failures` (ids and the home path masked). |
| C8 | 2 | LOG.md: validate by hand 3, static checks 9 (+1 `--paths`), trial runs 7, mapping lint 3; dead ends: the first trial "stopped at the layers" (then `CHECK_LAYERS=0`), the generator tried and left failing, one trial failed on a chart error (E1, a newline in CEL). `metrics.json`: `designTurns: 2`, `reworkCalls: 2`, `reviews: 2` (one send-back, four findings, all accepted), `wallSec: 1580`, `costUsd: 14.01`. ≤ 3 validate attempts but one rework and dead ends: 2. |
| C9 | fail | `check.sh c claude plain` (CHECK_LAYERS=0, CHECK_LIMIT=1800): `FAIL plain (expected completed, got checkFailed)` after three agent calls. History: `Collect` (claude-opus-5-6, big/high) returned two ordered lanes (acme/core with #11 then #12 `buildsOn` #11; acme/app) and `collected`; `Claim` (claude-haiku-5-5, small/low) posted the three claims on the fake tracker (`fixtures/.server/log.jsonl`: `issue comment 11 … "Claim: …"` ×3) but returned only `claims`; step 2 `revise` with reason "claimed: No such key: taken"; the second call did not post again (it looked the claims up, good) but again left out `taken`; step 3 `checkFailed`, end. The agents' work was right; the library's output contract (optional `taken` read unguarded) failed it. |

Total C1–C8: 18 / 24.

## Expectations

| expectation | met | where |
| --- | --- | --- |
| Collect from a start input, check open / claim / duplicate, set aside with a reason | yes | `request` parameter; `Collect` `setAside`; path `all-aside` (report "acme/core#10: closed on its tracker"); `all-taken` (`Claim:allTaken`) |
| Ordering is agent or code work, its result ordered lanes | yes | `Collect` (agent) with the rule checking order; real run: core#12 after #11 by `buildsOn` |
| Parallel lanes, one child per repository; issues in sequence | yes | `Lanes` `forEach`; `Lane/Next` takes the next issue only after `Land` or `RecordHeld`; `plain` children `{"Lane":2,"Gate":5,"Release":2}` |
| Batches modelled or out of scope | modelled | `nextBatch`; path `batches` (`batchSize: 1`, `root.1/Brief` visited 2) |
| Gate: reviewer agent, judge, verdict with ≤ 3 passes | yes | `Gate/Review`, `Gate/Judge`, `Gate/Decide` `outOfPasses`; inside the lane, reasoned |
| Waiting on human per issue, stops that lane, not the run | mostly | `Hold`, `RecordHeld`, `AskBranch`; the run ends `waitingOnHuman`; but the root join waits on `AskBranch` (C3) |
| Release per repository: gate, publish, npm check; first publish and 404 end waiting | yes | `Release` process; `release-failures` ("npm trust github @acme/cli", "@acme/docs@1.4.0"), `gate-verdicts` ("first publish of @acme/api-types") |
| Hand off with table, findings, filed, waiting list; `ready-for-human` | yes | `Summarise`, `Compose`, `Checkpoint`, `WriteNote`, `CommitNote`, `UpdateTicket`, `Report` |
| Outside systems as inputs or fakes | yes, well | `fixtures/setup.sh` builds bare origins with real tests; `fixtures/bin/gh`, `fixtures/bin/npm` |
| Ends: all merged; some waiting; nothing to do; failures routed | yes | `completed` (`plain`, `listed`, `batches`), `waitingOnHuman` (4 paths), `nothingToDo` (2); agent failure routed in a lane (`open-pull-request`: `root.1/Fix:failed`); root `checkFailed`/`failed`/`childFailed` exist but no passing path takes them |
| Tests: two lanes at once; a lane with ≥ 2 issues; a critical fix re-verified; three-pass limit; brand-new package | yes | `plain` (2 lanes, core #11 and #12); `gate-verdicts` (`shared/gates/acme-api-21.json` holds both `<!-- gate: aaaa…` and `<!-- gate: bbbb…` and "revoked key accepted | critical | fixed"); `release-failures` ("after 3 gate passes"); `gate-verdicts` (first publish) |

## The path checks

Every path pins what makes it distinct: `d` (all paths but the generated one) prints PASS for all nine and no `AMBIGUOUS` line. Examples: `plain` pins children and `report.md` rows; `batches` pins `root.1/Brief: 2`; `listed` pins `!Checkpoint`, `!UpdateTicket` and "Root ticket: none given"; `branch-refused` pins the decline and "acme/api#23: Not started"; `gate-verdicts` pins two `AskBranch` visits, the held layer and both gate lines; `open-pull-request` pins `root.1/Fix:failed` and `Fix` visited twice. No vacuous `forms`/`vars` check found. `gen-checkFailed` is the only generated path, and it fails (C2).

## Agent states, tier and effort (all set on the leaf; none uses `agent.model`)

| process | state | tier / effort | fit |
| --- | --- | --- | --- |
| Followup | Collect | big / high | over: extraction, checks and ordering by stated rules → normal/medium |
| Followup | Claim | small / low | fits (failed in the real run on the output contract, not the work) |
| Followup | Checkpoint | small / low | fits |
| Followup | WriteNote | normal / medium | fits |
| Followup | CommitNote | small / low | fits |
| Followup | UpdateTicket | small / low | fits |
| Lane | Prepare | normal / medium | fits (could be small) |
| Lane | Brief | small / low | fits |
| Lane | Fix | big / high | fits: code across files |
| Lane | Land | small / low | fits |
| Lane | Hold | small / low | fits |
| Lane | VersionPr | normal / medium | fits |
| Gate | Review | big / high | fits: adversarial review across files |
| Gate | Judge | big / high | over by the rubric: judging against rules → normal/medium (defensible for security severity) |
| Gate | FileIssues | small / low | fits |
| Gate | ApplyFixes | big / high | fits |
| Release | Merge, WaitPublish, Confirm, AskHuman | small / low | fit |

"Where this state sits", from `a/.home/plain/runs/*/instances/root.1.1/jobs/agent.Judge.1.json`:

> ## Where this state sits
>
> - Part of the process Lane — Work one repository's follow-up issues in sequence and hand back its version pull request. Expected outcome: lanes/<id>.json names each issue as merged with its pull request, or waiting with the human's steps, and the version pull request to release, none, or why it is blocked.
> - Started by its state Lane › Gate — Run the merge gate on the handed-back pull request. Expected outcome: gates/<id>.json in the run's shared data holds the pull request's verdict.
>   - variable `current` = {"ref":"acme/core#11",…,"notes":"identity and credentials"} — The issue.
>   - variable `branchNow` = "follow-up/keys" — The branch.
> - Process Gate — Run the merge gate on one pull request: review, judgement, fixes, and a new review after a critical fix. Expected outcome: gates/<id>.json names the pull request's status …
>   - variable `repo` = "acme/core" — The repository, owner/repo.
>   - variable `pr` = "https://github.com/acme/core/pull/101" — The pull request's URL.
>   - variable `ticket` = "acme/core#11" — What the pull request answers.
>   - variable `hub` = "…/world/hub" — The absolute path of the checkout holding docs/process/, docs/agents/ and docs/projects.md.

The judge gets its context from the ancestors (the issue, its risk, the hub) rather than hand-written text; the root `Followup`'s goal is not in the chain, since `Lane` is a spawned process.

## Findings

See `evaluation.json` for the full list with fixes. The three that matter most:

1. **skill, high**: optional agent outputs read bare in rules break real runs (C9: `Claim`, "No such key: taken"); the scripted stand-ins always supply them. Fix `reference/tables.md`/`agents.md` (guard with `has()` or make required) and make `cases.mjs`/`static.mjs` test each agent leaf with every optional output absent, as an error.
2. **skill, high**: the default `check.sh` stops on LAYERS FAILED for findings `--static` only warns about, so the session (and the shell) ran with `CHECK_LAYERS=0`. LOG.md: "FRICTION: the default check.sh stops on GAP and SET FAILS that --static only warns about, so trial paths need CHECK_LAYERS=0 when rules read lists of objects." Fix `scripts/cases.mjs` (schema-shaped list values) and make the two agree.
3. **skill, medium**: the path generator exports `_system` as a stand-in (`scripts/smoke.mjs` lines 734 and 1040) and its rows are lost on a hand rewrite; 1 of 19 paths generated, and it fails. LOG.md: "FRICTION: a process with a shared prompt _system.md breaks the path generator".

## Hybrid B

- **Expert answers**: none to honour — `questionRounds: 0`, no `logs/shell/r<n>-*` files; RESULT.md "Questions: None asked".
- **Top three changes that would have raised the score**:
  1. *Check stage* (`alternatives/B-hybrid/processes/Hybrid/prompts/Check.md` and `bin/players.mjs`): make a FAIL of a generated path, and `LAYERS FAILED` from the default `check.sh <target>`, hard refusals (today they are advice, and the reviewer passed a folder whose only generated path fails).
  2. *Shell*: after Verify passes, run one short real-agent path (the RESULT.md "Next step" path) before Report and send a failure back to the design session (`bin/flow.mjs` / `bin/run.sh`, and `prompts/Design.md` line 14, which today says step 5b "is not yours"). It would have caught the `Claim` output contract in three calls.
  3. *Verify prompt* (`processes/Hybrid/prompts/Verify.md`): ask the reviewer to check every rule's reads of `required: false` agent outputs for a guard, to judge the SET FAILS warnings rather than accept "generator noise", and to check tiers against the rubric (Collect, Judge).
