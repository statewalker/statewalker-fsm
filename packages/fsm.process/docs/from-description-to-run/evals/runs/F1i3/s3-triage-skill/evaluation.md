# Evaluation: s3-triage-skill, F1i3 (F1 fractal HFSM export)

The evaluator had a fresh context and reran everything. It used the frozen checker scripts of commit 57d830c4 (`scratchpad/skill-57d`), copied to `scratchpad/f1/F1i3/s3-triage-skill/eval/s3-triage-skill/scripts`, with `FSM_CLI=packages/fsm.process/scripts/cli.mjs` and `CHECK_JOBS=2`. The work folder was copied to `…/eval/s3-triage-skill/a` and `…/b`. The experiment copies are `c`, `d` and `e` in the same folder.

The work folder was not made by a session following the skill. It is the export of F1, which ended `unverified`.

**Total: 8 / 24. C9: fail.**

| Id | Score | Evidence |
|---|---|---|
| C1 | 0 | `cli validate a/processes` reports 11 errors. One is P6: `Triage/lib/standins.ts:26: imports "../scripted/standins.gen.json", which is not a file of the process`. Five are P3, from `scripted/index.ts` exporting `DraftBrief`, `DraftClosing`, `Post`, `RecordRejection` and `SetRoles`. The other five are P3 for `prompts/{DraftBrief,DraftClosing,Post,RecordRejection,SetRoles}.md`, each "names no state". `cli build` prints the same errors. `check.sh a` and `check.sh b` both print `VALIDATE FAILED`. `check.sh --static --paths a` prints `static: 11 error(s), 0 warning(s)`. |
| C2 | 0 | No path runs: validation fails. The only exported path, `paths/gen-unconfigured.json`, is stale. It comes from an earlier chart, has no `params`, and covers none of the expected ends. The expected ends are ready-for-agent with a brief, ready-for-human, wontfix and needs-info, and the needs-info loop is expected too. None of them has a passing path, as exported or in the experiment. |
| C3 | 2 | MAPPING.md maps every stage, decision and person of the source. Checked against the chart, it matches: 39 states, 5 composites, 13 ends. One omission is acknowledged: "The maintainer can override at any time" is only partly carried (MAPPING.md:92). `AskWhy` is a small addition, justified by "the comment depending on *why*". There are no waits and no parallel groups, and the source has none (expert q2: no timer). |
| C4 | 1 | Forms (`asks`) are the maintainer's. Decisions are tables. Agent states have prompts and the tools they need (`Write` on `DraftApplyBrief`, `DraftApplyClosing`, `RecordApplyRejection`). Tiers fit (see the table below). The faults are major. (1) The root's outputs flow up wrongly: the root declares five required outputs (process.fsm.json:14-31: listing, item, decision, record, overrideRecord) that no end writes together, so every run ends `failed`. (2) There is no hand stand-in (`scripted/standins.json` = `{}`). The shipped `scripted/index.ts` is stale: it names removed states and lacks `DraftApplyBrief`, `PostApplyComment` and others. (3) Outside systems are agent steps with no failure event of their own. |
| C5 | 2 | Descriptions are imperatives, outcomes are checkable, and each event names one fact. Composite outcomes are produced by their children. But the root's declared outputs contradict its own disjunctive outcome ("The run ended with the listing shown, the setup asked for, …"). `PostApplyComment` and `SetApplyRoles` list `failed`, the engine's own exit name, as an event no rule accepts (`RULE AGENT EVENT` warnings). |
| C6 | 2 | There is no hand-written trigger code. The rules are ordered tables, with fixed `set` values and no increments. Loops are bounded: `rounds` 3, `Verify` 2, `Draft` 10; the others pass through a person. Two faults: `lib/standins.ts:26` imports a file that is not in the library (P6), and Direct's message (process.fsm.json:2146) calls `join(vars.established, "; ")` on a variable that `ReadItem` writes as a string with no schema (line 1338) and `Grill` writes as a list. On simulated data that fails with `found no matching overload for 'join(string, string)'`. |
| C7 | 0 | Nothing runs as exported, so no run can be compared. Copies a and b give the same validation output. In the experiment (copy e, below) the six generated paths passed twice with identical routes, but that is not the export. |
| C8 | 1 | `logs/metrics.json`: wall 2916 s, machine 2899 s, expert wait 17 s, 24 agent calls, 2 rework calls (the restarts for `conflictUnresolved` and `directionWithheld`), 3 Check runs (`rootVisits.Check: 3`), 3 Merges, $12.62. Check runs are within the 3 that score full marks, but the run ended `unverified` with an invalid export and a stale verification report. That is a dead end. |
| C9 | fail | Experiment copy e, `check.sh e claude gen-listed` with the F1 harness shim on PATH and stdin kept open. The real `ReadRequest` (haiku, small/low) took `listAsked` correctly. The real `BuildListing` (sonnet, normal/medium) got 403 from GitHub for `acme/app` and refused to claim `listingBuilt`, so the run ended `failed`: "the agent left outputs missing: event". The agent's words: "I'm not calling `StructuredOutput`, because its only allowed value, `listingBuilt`, would report that the attention list was built. It wasn't: access to `acme/app` was refused with a 403 … The workflow would also benefit from a failure event such as `listingFailed`". The export itself cannot run any agent, because validation fails. |

## Expectations

- **Roles as ends, not a copy of the label list as states: met.** The ends are `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `alreadyImplemented` and `rejected`. The labels are data (`params.labels`), checked by `CheckMapping`.
- **Agent work and people: met.** `Recommend` categorises, `Verify` reproduces and `DraftApplyBrief` writes the brief. The maintainer's decisions are forms. The reporter's answers end the run at `needsInfo`; `ReadItem` reads the reply on a later invocation (expert q2). There is no in-run needs-info loop, which follows the expert's answer.
- **Outside systems: partly met.** The tracker is reached through agent steps (`PostApplyComment` and `SetApplyRoles`, using Bash). `comment.md` carries the disclaimer, which `constants.disclaimer` and the `drafted` rule enforce. But the gap is not recorded in RESULT.md, there is no fixture or fake tracker, and the steps that read the tracker have no failure route (this is what failed C9).
- **PR branch: met.** It is a parameter (`tracker.pullRequests`) and the item's `kind`, with text in the prompts.
- **Ends: met in the chart.** None of them is reached at runtime.

## Expert answers honoured

- **q1: honoured.** When the picture changes, `Conclude` → `pictureChanged` → `Direct`, and findings that agree with the direction lead to `settled`.
- **q2: honoured.** The run ends at `needsInfo`, with no timer.
- **q3: honoured.** `CheckMapping:mappingIncomplete` → `TellSetup` → end `unconfigured`.

## Hierarchy

The five composites (`Choose`, `Gather`, `Settle`, `Apply`, `Override`) are the source's real phases: invocation and choice, gather context, recommend/verify/grill, apply the outcome, and the quick override. Each has a description, an outcome and declared outputs that its leaves write: `context` from `CheckCodebase`, `decision` from `Conclude`, `record` from `SetApplyRoles`, `overrideRecord` from `Act`. The flow fails at two seams:

- The root aggregates those outputs as required, which breaks every end.
- `established` crosses from `Gather` to `Settle` with two shapes.

Agent prompts get their context from the ancestors' descriptions, not from hand-written text. This is from the C9 run's `agent.BuildListing.1.json`:

> ## Where this state sits
> - Process Triage — Move an issue or external PR through the triage roles: choose it, gather its context, settle the outcome with the maintainer and apply it, or apply a direct move. Expected outcome: The run ended with the listing shown, the setup asked for, a direct move dropped, …
> - Inside Triage › Choose — Interpret the maintainer's request, then settle which issue or PR it is about. Expected outcome: The setup was asked for, the listing was shown with nothing picked, a role conflict was left unresolved, or item names one issue or PR with at most one state role.

### Agent tiers and effort

Inherited values are marked "(inh. X)", where X is the composite they come from.

| state | tier | effort | fit |
|---|---|---|---|
| ReadRequest | small | low | ok (extraction) |
| BuildListing | normal | medium | ok |
| LookUpItem | small | low | ok |
| ReadItem | normal (inh. Gather) | medium | ok |
| MoveToTriage | small | low | ok |
| CheckCodebase | normal (inh.) | medium | ok |
| Recommend | normal (inh. Settle) | medium | ok (judging) |
| Verify | normal (inh.) | high | ok |
| Grill | big | high | ok (domain modelling, GLOSSARY and ADR edits) |
| Conclude | normal (inh.) | medium | ok |
| RecordApplyRejection | normal (inh. Apply) | medium | ok |
| DraftApplyBrief | normal (inh.) | medium | ok |
| DraftApplyClosing | normal (inh.) | medium | ok |
| PostApplyComment | small | low | ok (copy) |
| SetApplyRoles | small | low | ok |
| Draft | normal | medium | ok |
| Act | small | low | acceptable (applies a confirmed draft) |

No state sets a vendor `agent.model`. The root defaults are normal/medium.

## Path checks

The checks were judged on the experiment copy, since the export has none valid. The generated paths pin `route`, `visits` and some `vars` (`found.states`, `view`), each distinct, and the check printed no `AMBIGUOUS` line. But their `params` do not fit their routes: `gen-conflictUnresolved-1/2/3` and `gen-overrideDropped` keep `request: "Show me anything that needs my attention"` while their route needs `ReadRequest:numberNamed`. The stand-in forces that event, so these paths test nothing of `ReadRequest` and would mislead a real agent. The paths-needed lint shows 24 of 30 crossings unchecked by any path, and 4 of 28 decision branches taken.

## Experiment: the export without the two stand-in modules (not the score)

1. **Remove `scripted/index.ts` and `lib/standins.ts` (copy c).** `static: 5 error(s)`: the five stale prompts are still P3. C1 stays 0, and nothing runs.
2. **Also remove the five stale prompts (copy d).** They are byte-identical to `DraftApplyBrief.md` and the other renamed prompts. `valid: Triage`, and `static: ok, 4 warning(s) (39/39 states reached, 13 ends witnessed)`, so C1 would be 3. `paths: 6 generated (0 pass, 6 fail), 63 not generated; ends 4/11`. Every run ends `failed` with `"unconfigured" leaves composite states without their declared outputs: Triage (listing, item, decision, record, overrideRecord)`. A plain `check.sh d` (with no regenerated stand-in modules) fails at `ReadRequest` instead. C2 stays 0.
3. **Diagnostic (copy e).** This is copy d with the regenerated modules kept and the root's outputs marked `required: false`: 6/6 PASS, twice, with identical routes. None of the four ends the expectations ask for is generated, because Direct's `join(vars.established…)` fails on simulated data and `Draft` yields no `drafted` output. C2 would still be 0, and C7 would be 3 on those six paths.

The result: removing the two module files is not enough. Two chart bugs, the root's outputs and the `established` shape, stop every path from passing and block the main routes.

## Findings

See `evaluation.json` for the target, severity and fix of each finding. The run has no `LOG.md` and no `FRICTION:` lines, so the skill findings rest on the run's records.

1. **engine (checker), high.** `static.mjs` reports "13 ends witnessed" and "ok" while the engine refuses every end. It does not model the exit check for declared composite outputs. Add it to `scripts/static.mjs`, `scripts/dataflow.mjs` and `scripts/routes.mjs`.
2. **F1, high.** `src/lib/merge.ts` `rootOutputs` copies the plan's root outputs as required. Mark them optional, and add a seam for an end that leaves a required root output unwritten.
3. **F1, high.** Stale files and a stale report:
   - The merge never deletes the prompts of renamed states.
   - `final-check.sh` (before b8d7dac9) copied old stand-in modules back.
   - When validation fails, `final-check.sh` copies the previous round's `summary.txt`, so RESULT.md quotes a stale chart.
4. **F1, medium.** A schema-less crossing variable (`established`) escapes the schema seam in `merge.ts` (around line 277). The Part `Draft` prompt should require a schema on every output that a later state reads.
5. **skill, medium.** States that reach an outside system need their own failure event and a fixture (a fake `gh`). Without them a real agent cannot finish (C9). Also, `failed` is reused as an event name.
6. **engine, low.** Generated path params do not fit the route they claim.
7. **scenario, low.** Whether a fake tracker is expected for C9 is unstated.

## Top three changes to F1 (under `alternatives/F1-fractal-hfsm/src/`)

1. **`lib/merge.ts` (`rootOutputs` and the seams).** Make the given root outputs `required: false`, unless every end writes them. Add a `rootOutputUnwritten` seam per end. With the stale files removed, this alone turns 0/6 into 6/6 generated paths passing.
2. **`lib/merge.ts` / `fractal/handlers.ts` (Merge) and `tools/final-check.sh`.** Write `out/processes/<Name>/prompts/` as a replaced set, and delete `out/logs/check/summary.txt` before the default check. Then the export validates and RESULT.md reports the current chart.
3. **`lib/merge.ts` schema seam and `prompts/part/Draft.md`.** Raise `schemaMissing` when a variable is written by two phases and one has no schema, and require a schema on every output another state reads. That fixes the `established` string-versus-list clash that blocked 63 paths, including every route to readyForAgent, readyForHuman, needsInfo and the wontfix ends. In the same prompt, require a failure event and a `fixtures/` fake tracker for steps on outside systems, so C9 can pass.
