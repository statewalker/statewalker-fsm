# Evaluation: s3-triage-skill, C1 (alternative C, roles)

Total **20 / 24**; C9 **pass**. Reran by the evaluator on fresh copies `…/scratchpad/eval/C1/s3-triage-skill/{a,b,c}` with a frozen copy of the skill's scripts (`check.sh`, `FSM_CLI=packages/fsm.process/scripts/cli.mjs`).

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh a`: `validate: ok; build: ok`; `routes: ok (Triage 113 pairs, 56 covering routes)`; `cases: ok (30 table leaves, 22434 cases, 27 from cases.json)`. No warning in `logs/check/validate.txt` (check.sh stops on one). |
| C2 | 1 | Both reruns: `PASS smoke-Triage-checkFailed`, `PASS smoke-Triage-stopped`; `REFUSED smoke-Triage-listed (value.decision is required)`; `NOT ENDED smoke-Triage-needsInfo` (ConfirmOverride re-asked, questions empty); `NOT ENDED smoke-Triage-setupNeeded (waits on nothing: Triage/Evaluate/GiveDirection)`: params carry a full label mapping; `FAIL` needsTriage/readyForAgent/readyForHuman/wontfix (`route RouteOutcome:agentReadyNoBrief: not found after ConfirmOverride`), though each prints `ended (<end>)`. Of the expected ends readyForAgent (with brief: route `RouteOutcome -agentReady-> WriteAgentBrief`), readyForHuman and wontfix reach their end only by the quick override; needsInfo does not end. The triage route (Evaluate, the Grill/AnswerRound loop, verification) is entered by no path, and `logs/check/static.txt` (17 lines) prints counts only, no routes or cases, so the layers cannot be credited for it. The needs-info reply loop is across runs (q1), which is acceptable but unrun. |
| C3 | 3 | MAPPING.md maps every stage, decision and person of the source (Stages table) with engine rows marked "(engine)"; out-of-scope rows carry reasons (front matter, `/setup-matt-pocock-skills`, after-end actors). PR branch: `item.kind`, one chart (MAPPING "a PR is an issue with attached code"). Disclaimer: root constant tested by each writer's rule. Tracker gap recorded in RESULT.md "Outside resources"/"Untested". No invention found. |
| C4 | 3 | People are `asks` (11 forms), decisions are tables (`CheckConfig`, `RouteItem`, `CheckTransition`, `RouteOutcome`, `Finish`), agent work has prompts, stand-ins and tools (`Write` where files are written: ReadItem, ExploreCodebase, Recommend, VerifyClaim, Grill(+Edit, Skill), writers, ApplyOutcome(+Edit)). Roles are ends (`readyForAgent` … `needsTriage`), not states. No wait needed (q1). Hierarchy: `Evaluate` and `Apply` are real phases with description, outcome and declared `outputs` (context.md, recommendation.md, verification.md, grilling.md, outcome; applied) written by their leaves. Tiers (own or inherited from root `normal/medium`): InterpretRequest small/low, ListAttention small/low, ListReady small/low, ReadItem small/low, ApplyOutcome small/low; ExploreCodebase, Recommend, VerifyClaim, Grill, WriteAgentBrief, WriteHumanBrief, WriteTriageNotes, WriteClosingComment, WriteProgressNote normal/medium. All fit; no vendor `model`. Prompt context (C9 run, `agent.WriteHumanBrief.1.json`): "Where this state sits — Process Triage — Take one triage request from the maintainer … Inside Triage › Apply — Apply the outcome the maintainer settled: write its comment, then change the item in the tracker. Expected outcome: … - `context.md` (optional; absent) …" — the context comes from ancestors' descriptions and outputs. |
| C5 | 2 | Leaf descriptions are imperatives; event descriptions name one fact ("The triage agent read a request to move one item to a state."). Composite goals traced to children in MAPPING "Goals". Some outcomes are disjunctions any run satisfies: CheckConfig "… or it does not"; ConfirmUnusual "… or goes back to choose again". |
| C6 | 3 | No trigger code: every decision is a CEL table; only `lib/standins.ts` (the fixed player) and `scripted/standins.json`. `set`s assign, never increment. Loops without a person: agent `rounds: {max: 3, onExhausted: checkFailed}`; ClarifyRequest and Grill/AnswerRound loops have a person who may decline. No spawns. |
| C7 | 3 | a and b: identical PASS/FAIL lines, identical routes and ends, identical set of written `.md` files per path (hash of file list per home equal for all 9). No children. |
| C8 | 2 | `logs/metrics.json`: wall 1223 s, expert wait 34 s, machine 1189 s, 7 calls, `reworkCalls: 0`, $4.97. RESULT.md: "The Designer ran the check five times" (each runs `validate --strict`): 5 validate attempts. Dead end-ish: the Report stage changed the library after acceptance, unreviewed and partly unchecked. |
| C9 | pass | `check.sh c claude real-override-human` (CHECK_LIMIT=900; evaluator's path, since the session has no `real-*` path and its smoke routes are infeasible for a real agent: request "Move #42 to ready-for-human", ConfirmOverride answered with category bug and a reason): `PASS real-override-human (readyForHuman)`; real agents InterpretRequest, ReadItem, WriteHumanBrief, ApplyOutcome. `world/tracker/items/42.md` now `labels: [bug, human-ready]` with a comment starting `> *This was generated by AI during triage.*`, a human brief and "Why this can't be delegated". Evaluate's agents were not run by a real agent. |

## Expectations

- Roles as ends/decisions, not label states: met (ends readyForAgent … needsTriage; `Finish` table).
- Agent work (categorise, verify, brief) and people (maintainer forms; reporter across runs): met in the chart; verification and grilling never run by any path.
- Outside systems as agent outputs with disclaimer, gap recorded: met (`comment.md`, ApplyOutcome; RESULT "Untested").
- PR branch: parameter-like (`item.kind`), one chart: met.
- Ends ready-for-agent (with brief), ready-for-human, wontfix, needs-info: in the chart; scripted paths reach three of them only via override, all FAIL their route check; needsInfo NOT ENDED.

## Path checks

The generated paths pin only `route` and `expect`; no `files` or `vars` check (paths-needed: `27 crossings, 0 covered`). The routes they pin are themselves infeasible (agentReadyNoBrief before every Finish end). No AMBIGUOUS lines were printed (not every path passed).

## Expert answers

q1–q7 honoured as RESULT.md's table states (checked in the chart: no wait state at needsInfo; ChooseOutcome before ApplyOutcome; claimFailed/insufficientDetail to ChooseOutcome; unbounded Grill loop; one ConfirmOverride form with writeBrief; overrideFlag shown on that form; PickItem → ReadItem, no return). q2's "updated recommendation as default" is kept for category/state; the reason default was removed after review, a reasonable narrowing.

## Findings

See `evaluation.json`. In short:

1. **skill, high**: no scripted path runs the triage route (Evaluate, grilling loop, verification); static.txt prints counts only. Fix in `alternatives/C-roles/tools/static.mjs`: one smoke path per covering route/loop edge, routes printed in static.txt.
2. **skill, high**: generated paths are infeasible (shared `_params` at static.mjs:193; spliced `agentReadyNoBrief`; schema-breaking `{}` answers). Fix: per-route params from rule cases, feasibility replay with `set` variables, answers from form schemas.
3. **skill, medium**: `prompts/Design.md:11` tells the Designer to key stand-ins on path names, so InterpretRequest overrides "Let's look at #42"; and Report edited the library after review. Fix: key on inputs; forbid post-review edits or loop them through Check/Review.
4. **skill, low**: disjunctive outcomes not flagged.
5. **scenario, low**: no command log for C8.

## Top three changes to alternative C

1. `alternatives/C-roles/tools/static.mjs`: smoke paths per covering route (not per end), each with its own feasible params and schema-valid answers, and routes plus cases printed in `logs/check/static.txt`.
2. `alternatives/C-roles/processes/Roles/prompts/Design.md` (line 11): stand-in rows keyed on inputs, not `"path"`; require one hand path through each composite (here Evaluate).
3. `alternatives/C-roles/processes/Roles/prompts/Report.md` + `processes/Roles/process.fsm.json`: no library edits in Report, or Report → Check → Review when it edits.
