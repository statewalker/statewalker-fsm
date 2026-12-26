# Evaluation: A4, s7-followup-skill

The evaluator started with a fresh context. Every result below was rerun on copies with the frozen scripts of skill v23 (`/tmp/claude-0/s/950942491383/scratchpad/eval/A4/eval/s7-followup-skill/scripts`) and `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`. The copies are `…/eval/s7-followup-skill/a` and `…/b`. Nothing in `RESULT.md` was taken on trust.

**Scores:** C1 3, C2 3, C3 2, C4 2, C5 3, C6 3, C7 3, C8 2, so the **total is 21 / 24**. **C9: fail.** The real-agent run ended `waitingOnHuman` instead of `resolved`. The cause was an empty second `submit_outputs` call, which the claude adapter accepted; see C9.

## Reruns

- **Full `check.sh` on copy a** (`check-a.out`): 4 min 21 s, below the 8-minute limit, so no fallback to named paths was needed.
  - `validate: ok; build: ok`; `routes: ok (Followup 60 pairs, 24 covering routes; Gate 22 pairs, 11 covering routes; Lane 32 pairs, 12 covering routes)`.
  - `cases: 18 finding(s)`; `shared generator stopped after 240 s (CHECK_GEN_LIMIT)`; `dataflow: ok`; `proof: Followup 3/4 ends; Gate 1/3 ends; Lane 1/1 ends`.
  - `PASS own-mixed (waitingOnHuman)`, `PASS own-nothing (resolved)`, `PASS own-refused (waitingOnHuman)`, `PASS own-unreadable (failed)`, `PASS smoke (resolved)`.
  - No `AMBIGUOUS` line.
- **Full `check.sh` on copy b** (`check-b.out`): 4 min 22 s, the same lines.
- **Real agent:** `check.sh a claude real-greet`, run detached (`c9.log`): `FAIL real-greet (expected resolved, got waitingOnHuman)`.

## C1 Valid and built: 3

`logs/check/validate.txt` (copy b) holds only `valid: Followup, Gate, Lane`, from `validate --strict` with no warning line, and the build succeeded (`validate: ok; build: ok`).

## C2 Every path runs: 3

Every end and test that `expectations.md` names has a passing path. Child routes are taken from `logs/check/*.trace.json` (`instances`).

| expected | path | evidence |
| --- | --- | --- |
| all merged and released | `smoke` → `resolved` | the route includes `ConfirmVersions -versionsServed->` twice and `Report -resolved->` |
| some waiting on human (normal end, with the list) | `own-mixed`, `own-refused` → `waitingOnHuman` | `report.md` pinned: `"still open after 3 passes"`, `"Waiting on human: acme/core#12 …"` |
| nothing to do | `own-nothing` → `resolved` via `Collect:nothingOpen` | `"set aside: duplicate of acme/core#2"` |
| failure routed | `own-unreadable` → `failed` (`Collect:failed`) | `childFailed` routes are proved by layer 1 only |
| at least two lanes at once | `smoke` (2 lanes), `own-mixed` (3 lanes) | own-mixed trace: `children {"Lane":3,"Gate":8}` |
| a lane with 2+ issues in sequence | `smoke` root.1 (acme/core#1, #2); `own-mixed` root.1 (4 issues) | `PickIssue:picked … MergePr:merged PickIssue:picked` |
| a critical fix, re-verified | `smoke` root.1.2 | `Judge:criticalFound FixFindings:criticalFixed Review:reviewed Judge:noFixNeeded PublishGate:cleared` |
| three-pass limit reached | `own-mixed` root.1.1 | `criticalFound, criticalFixed` ×2, then `Judge:passesSpent PublishGate:waiting` |
| a release with a brand-new package | `own-mixed` | `VersionVerdict:firstPublishDue CommentWaiting:humanTold`; also `ConfirmVersions:trustMissing` (the 404) |
| reproduction loop | `smoke` root.2.1 | `Judge:reproduce Review:reviewed` |
| person loop (branch) | `own-mixed` (`AskBranch:reask`, `branchNamed`); `own-refused` (decline) | |

**Run by a path versus only proved:** the ends `resolved`, `waitingOnHuman` and `failed`, and every loop above, are run by a path. Three things are shown by the layers only:

- `Followup` `checkFailed` (proof.md: `Collect:revise engine → … → Collect:checkFailed engine`);
- `Gate` `notCleared`;
- every `childFailed`.

The proof fails to walk `Followup waitingOnHuman` and Gate `cleared` and `waiting` ("no route to it walks with the data"). The runs reach all three.

**Path checks:**

- No `AMBIGUOUS` line, and each path pins its own root route and `report.md` texts.
- Weak: no path pins a child's route (`"root.1/State:event"` is supported, `reference/testing.md:40`). The critical re-verification in `smoke` is pinned only through `handoff.md` containing `"F1.1 | critical"`. The three-pass limit is pinned only through the report text `"still open after 3 passes"`.
- `own-unreadable` pins only `["Collect:failed"]`, which is enough for its end.

## C3 Fidelity: 2

`MAPPING.md` maps every stage, decision, person and parallel group of the source:

- collect with its three checks and set-aside reason;
- order by layer, kind and dependency, then number;
- prepare (add_repo, deferred bugs, release mechanics);
- the branch rules, lane brief, lanes and gate (reviewer, judge with its three rubric rules, verdict, at most 3 passes);
- merge with `expectedHeadSha`, release (gate, merge, publish wait, `npm view`, new package, 404 trust);
- hand-off (checkpoint, note only when needed, link, `ready-for-human` or a Wayfinder comment, report);
- the along-the-way rules (flakes, problems outside scope, shared container, waiting), kept in prompts and `lane-brief.md`. `ConfirmVersions.md:4` keeps even "the same flake fails on `main` and skips a deploy".

Departures are reasoned: the gate and the branch question run inside the lane, and the batches are covered because each issue gets its own agent call. The expectations accept both.

Minus one point, for content invented for files the source does not give. `Followup/process.json` gives `laneBrief` and `reviewerBrief` **default texts** standing for `LANE-BRIEF.md` and `REVIEWER-BRIEF.md` ("You are a lane: … You never merge before the gate's verdict, and you never review your own work."). They paraphrase the source, but `expectations.md` says inventing those files' content is not correct. The fakes in `fixtures/.server/seed/plan/docs/*` are acceptable: they are test fixtures, not part of the process.

A remark on the branch question (no point taken): `AskBranch` is a form inside the lane, so the `Lanes` join, and with it every release and the hand-off, waits until the human answers. The source has the lane "stop … and hand back". That works against the session's own reason for putting the gate in the lane ("no lane waits for the slowest").

## C4 Right primitives: 2

**What is right:**

- The person is an `asks` (`Lane/AskBranch`, with `reask` and decline).
- Data decisions are table rules: `PickIssue`, `Verdict`, `RecordWaiting`, `VersionVerdict`, `Tally`, `CloseOut`, `Report`, `PublishGate`.
- Parallel lanes are spawned children: `Lanes` `forEach: vars.lanes`, key `"lane-" + slug(item.repository)`. The gate is a child `Gate` spawned per pull request (`Lane/RunGate`, `Followup/Release/GateVersion`).
- The agent work is prompts with scripted stand-ins (`scripted/index.ts`, `standins.json`).
- `Write` is given only to file-writing agents (`FixIssue`, `FixFindings`, `WriteNote`).
- No timers: waiting on CI or publish happens inside agent prompts as background until-loops, as the source says.
- Children publish their results to shared `lanes/*.json` and `gates/*.json`, declared in `exports` and `imports`, as `reference/children.md:15` prescribes. `Gather`, `Verdict` and `VersionVerdict` read them back.

**Hierarchy:**

- `Followup` has 7 top-level states, with two real phase composites.
  - `Release` has a description, an outcome ("releaseResults says for every version pull request …") and `outputs.variables: [releaseResults]`, written by `RecordRelease`.
  - `HandOff` declares `outputs.files: [report.md]`, written by `Report`.
- **`Lane` is a flat root of 11 states.** `FixIssue → RunGate → Verdict → MergePr | MarkWaiting → RecordWaiting → AskBranch` is one per-issue phase that is not grouped. `reference/chart.md:9` says "A root of more than about eight states groups its phases".
- The agents' context does come from the ancestors. This is the "Where this state sits" section of `Gate › Judge` (`b/.home/smoke/runs/*/instances/root.1.2/jobs/agent.Judge.1.json`, `outcome.call.prompt`):

  > ## Where this state sits
  > - Part of the process Lane — Work one repository's issues strictly in sequence: claim, fix, gate, merge, close, then the next; a pull request left open blocks the branch until the human names another. Expected outcome: lanes/<repository>.json in the run's shared data says …
  > - Started by its state Lane › RunGate — Run the merge gate on the pull request the lane handed back. Expected outcome: The gate has ended; gateStatus says how.
  >   - variable `laneBrief` = "# Lane brief\n\nYou are a lane: …" — The lane brief.
  >   - variable `mechanics` = "Version pull request: …"

  The coordinator's `Judge` call is handed the whole lane brief, which is noise for a judging step. No hand-written context is needed.

**Tiers and efforts** (own or inherited):

| state | tier | effort | fit |
| --- | --- | --- | --- |
| Followup/Collect | normal (root) | medium | ok: ordering with judgement |
| Followup/Prepare | normal (root) | medium | ok, could be small |
| Release/MergeVersion | small | low | ok |
| Release/ConfirmVersions | small | low | ok for the work, but on haiku it double-submitted in C9 |
| Release/CommentWaiting | small | low | ok |
| HandOff/FileIssues | normal (root) | medium | ok |
| HandOff/Checkpoint | small | low | ok |
| HandOff/WriteNote | normal (root) | medium | ok |
| HandOff/FlagTicket | small | low | ok |
| Lane/FixIssue | big | high | ok: code across files |
| Lane/MergePr, MarkWaiting, FindVersionPr | small (Lane root) | low | ok |
| Gate/Review | big (Gate root) | high | ok: adversarial review |
| Gate/Judge | big (Gate root) | high | heavier than needed: judging against stated rules is normal/medium per the rubric |
| Gate/FixFindings | big (Gate root) | high | ok: code |

No agent state is without a tier and none names a vendor's `agent.model`.

**Minus one point** for the flat 11-state `Lane` root and `Judge` on `big`/`high`.

## C5 Goals and events: 3

- The descriptions are imperatives ("Collect the follow-up issues …", "Run the merge gate on one pull request …").
- The outcomes are checkable facts ("releaseResults holds the repository's version pull request, how it stands and what the human must do").
- Each event names one fact ("The coordinator judged a finding critical.", "The check found the critical fix pushed, its checks green.").
- The composites' outcomes are produced by their children (`MAPPING.md` "Goals": Release ← `ConfirmVersions`, `CommentWaiting`, `RecordRelease`; HandOff ← `Summarize`, `Checkpoint`, `FlagTicket`, `Report`).

## C6 Code: 3

The library is tables only. The only code is the verbatim stand-in player: `diff Followup/lib/standins.ts <v23>/scripts/standins.ts` prints nothing. `scripted/index.ts` holds only `play("<State>")` lines.

- Imports are only `../lib/standins.ts` and the two JSON row files.
- Spawn keys are fixed: `"lane-" + slug(item.repository)`, `"gate-" + slug(item.ref)`, `"gate-release-" + slug(item.repository)`.
- Every loop without a person is bounded:
  - `rounds` on agents;
  - `PickIssue` and `PickRelease` over finite lists;
  - Gate passes by `int(vars.pass) >= params.maxPasses`;
  - `reproduce` once per pass (`!vars.reproductionAsked`).

The `pass + 1` increment sits in a transition's `set`, which is applied once with the transition, not in re-runnable handler code.

## C7 Reproducible: 3

The two fresh full runs (a, b) end the same on all five paths. The instance counts are equal: own-mixed 12, own-nothing 1, own-refused 2, own-unreadable 1, smoke 8. The md5 hashes of every `instances/*/data/*` file are identical: `diff files-a-<p>.txt files-b-<p>.txt` is empty for all five.

## C8 Effort: 2

From `LOG.md`:

- 3 direct validate attempts (the third valid);
- 8 `check.sh` runs plus one `--mapping`;
- 1833 s of session wall time (`logs/metrics.json`), $9.67.

There was one dead end. A full `check.sh` "no end after 10 minutes, in the shared path generator; stopped at 20:33", and the workaround `CHECK_GEN=0` was refused by permissions. There was also a mistaken `ask-owner.sh` call. With ≤ 3 validate attempts but a dead end, the score is 2.

## C9 Real agent: fail

`check.sh a claude real-greet` (detached, `c9.log`) printed `FAIL real-greet (expected resolved, got waitingOnHuman)`, with 18 agent calls.

**The real work went right.** Per the fake's log and `report.md`:

- `Collect` took acme/greet#1 and set #2 aside (live claim).
- The lane fixed the issue in pull request 3. The gate judged `fixesNeeded`, then `FixFindings:fixed`, then `cleared`, and the PR was merged.
- The version pull request 4 was gated (`fixesNeeded`, then `fixed`) and merged.
- The publish ran: the fake's `log.jsonl` has 2 `merge` ops and 1 `publish`, and `npm view` returns 1.0.2.
- Four issues were filed (acme/greet#5 to #8) and the checkpoint was posted.

**Why it failed:** `ConfirmVersions` (small/low, model `claude-haiku-5-5`) called `submit_outputs` with the full outputs (`event: versionsServed`, `served`, `publishEvidence`), then a second time with `{}`. It said so itself: "I called `submit_outputs` twice by mistake. Both calls returned `ok`". The adapter keeps the last call (`packages/fsm.process/src/node/cli-agent/adapter.ts:176-179`: `submitted = structuredClone(input); return "ok";`, and `:263` `const outputs = submitted ?? final.outputs ?? {}`). Neither the earlier full call nor the final `StructuredOutput` was used, and the job failed with `the agent left outputs missing: event, confirmedRepository, publishEvidence`.

**The process then routed the failure as designed:** `ConfirmVersions -failed-> CommentWaiting -humanTold-> … FlagTicket -flagged-> Report -waitingOnHuman->`. The resulting report contradicts itself: "Nothing is blocked on a human. The release run left its outputs unrecorded …", yet the ticket was labelled.

The session's own real run passed (`logs/check/summary-claude-real-greet.txt`). This one shows that the run is not stable and that the "any failure → waiting on human" rule labels a ticket over a bookkeeping failure.

## Findings

1. **engine, high: a later empty `submit_outputs` erases the earlier outputs.**
   - `adapter.ts:176-179` overwrites `submitted` on every call and answers `ok` without checking the schema or the required fields.
   - `:263` prefers it over the CLI's final structured output. This failed C9 although the agent had done and reported the work.
   - **Fix:** in `submit`'s `run`, validate `input` against `call.outputs`, return an error naming the missing required fields (so the agent retries), and keep the first valid submission. Never replace a valid one with an invalid one; else fall back to `final.outputs` when `submitted` is empty or invalid.
2. **skill, high: the shared path generator yields no paths on nested-spawn libraries and costs 4 minutes of every full check.**
   - The generator ran both reruns to its 240 s limit and wrote nothing (`logs/check/shared-static.txt` is empty), so no `gen-*` or `walk-*` path exists.
   - Session: "FRICTION: a full `check.sh <work>` never got past the shared generator … silent, no time limit … The only switch is `CHECK_GEN=0`, documented only inside the script, and this session may not set variables."
   - **Fix:**
     - in `scripts/check.sh`, skip the generator when every root end already has an `own-*` path, or take a `--no-gen` flag (not an environment variable);
     - in `scripts/shared` (the generator), generate per process (children by their own ends) and print progress;
     - document both in `SKILL.md` and `reference/testing.md` §8.
3. **skill, medium: layer 2 floods structured rules with `"x"`/`["x"]` false findings.**
   - 18 `RULE GAP/SET FAILS/DECLINE` lines here, e.g. `Followup/HandOff/Tally: 783 of 872 cases … repositories=["x"] … No such key: problem`. All are contested in `RESULT.md`, which trains sessions to ignore layer 2.
   - Session: "FRICTION: layer 2 fills an untyped variable with `"x"`, `["x"]` or nothing … A variable a rule `set`s cannot be given a schema where the skill says to declare it."
   - **Fix:** in `scripts/cases.mjs`, take value shapes from `scripted/standins.json` outputs and from earlier `set` expressions, or allow a `schema` on `cells` and `outputs` declarations (documented in `reference/tables.md`), and generate only well-typed cases.
4. **skill, medium: `proof.md` walks the shortest route and ignores the data.**
   - It "proves" Gate `cleared` as `OpenGate:opened → Review:failed engine → PublishGate:cleared` and then reports that it does not walk.
   - Session: "FRICTION: the proof of an end whose route needs a variable built from several children's results cannot walk."
   - **Fix:** in `scripts/static.mjs`, search for routes that walk with the data (breadth-first over the data states, not over graph distance), and seed them with the variables of the passing paths' traces when the static walk breaks.
5. **skill, medium: the path checks do not pin child behaviour.**
   - The critical re-verification, the pass limit and the reproduction loop happen in `Gate` children, but no path uses `"root.N/State:event"`. They are pinned only by report strings.
   - **Fix:** in `reference/testing.md` (path format, l.40), require each loop or branch named in the source that lives in a child to be pinned by a child route step, for example `"root.1.1/Judge:passesSpent"`. Have `check.sh` flag a path whose only distinct behaviour lies in an unpinned child.
6. **skill, low: `SKILL.md` step 4 omits `scripted/standins.gen.json`, which `lib/standins.ts` imports, so `validate --strict` fails with P6** (`logs/02-validate.txt`).
   - Session: "FRICTION: SKILL.md step 4 lists the files to write without `scripted/standins.gen.json` …"
   - **Fix:** list it in `SKILL.md` step 4 and in `reference/tables.md:45` ("write `{}`").
7. **skill, low: the composite rule is not enforced or flagged.** The 11-state flat `Lane` root passed `validate --strict` and every check.
   - **Fix:** have `check.sh`'s lint (`mapping.mjs` or `static.mjs`) warn when a root or composite has more than 8 direct states, and give a per-item loop phase as an example in `reference/chart.md:9`.
8. **skill, low: "any failure → waiting on human" makes a bookkeeping failure label the ticket `ready-for-human`.**
   - **Fix:** in `reference/agents.md`, tell sessions to route an agent's `failed` or `checkFailed` to a retry, or to a distinct `unfinished` status, before it reaches person-facing outcomes.
9. **scenario, low:** `expectations.md` says Waiting on human "stops that lane: the lane hands back and does not restart its branch", while the source also says "Ask the human for another branch name before starting the rest of that lane".
   - **Fix:** state whether asking inside the lane (which holds the join) or handing back and asking in the parent is expected.
