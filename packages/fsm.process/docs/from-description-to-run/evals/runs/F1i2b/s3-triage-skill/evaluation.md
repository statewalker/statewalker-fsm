# Evaluation: s3-triage-skill, F1i2b (F1 fractal HFSM export, second run on the F1i2 library)

Evaluator reruns, all on copies under `/tmp/claude-0/s/064936123472/scratchpad/f1/F1i2b/s3-triage-skill/eval/s3-triage-skill/` (frozen `scripts/`, `FSM_CLI=packages/fsm.process/scripts/cli.mjs`, `CHECK_JOBS=2`):

| run | command | result |
| --- | --- | --- |
| static + generated paths, copy `a` | `timeout 900 scripts/check.sh --static --paths a` | `static: ok, 17 warning(s) (1 processes, 34/34 states reached, 14 ends witnessed; 30 table leaves, 17233 cases; 86 reads checked)`; `paths: 1 generated for Triage (1 pass, 0 fail), 88 not generated; ends 1/12, decision branches 1/62` (the same as the session's `logs/check/summary.txt`) |
| default check, copy `a` | `scripts/check.sh a` | `validate: ok; build: ok`, `routes: ok`, `cases: 4 finding(s)`, then `LAYERS FAILED: a route or rule finding above (ROUTE/RULE lines); the paths did not run` (exit 1) |
| paths without layers, copies `a`, `b` | `CHECK_LAYERS=0 scripts/check.sh a` then `b` | both `PASS gen-setupMissing (setupMissing)`; one instance each, `setup-needed.md` md5 `d598cf4c…` in both |
| evaluator probe, scripted, copy `c` | `CHECK_LAYERS=0 scripts/check.sh c probe-listShown` | `FAIL probe-listShown (expected listShown, got failed)`; history: `Interpret … the agent failed: standins.json has no row for Interpret (visit 1 …)` |
| evaluator probe, real agent (C9), copy `c` | `PATH=…/F1-fractal-hfsm/harness/bin:$PATH CHECK_LAYERS=0 scripts/check.sh c claude probe-listShown` | `PASS probe-listShown (listShown)`; `agent.Interpret.1.json: claude`, `agent.ListItems.1.json: claude` |
| validate / build directly | `cli validate a/processes`; `cli validate --strict`; `cli build … --home` | `valid: Triage` (both), build prints the bundle hash |

The probe path (`c/paths/probe-listShown.json`, not in the repository) gives `request: "Show me anything that needs my attention"`, `trackerConfig` (`access`: read `$FIXTURES/tracker.json`, no gh), all seven `labels`, `repoDir: $FIXTURES`, and answers `pickItem` with `{}`. `c/fixtures/tracker.json` holds 6 issues: one unlabelled, two needs-triage, one needs-info with a reporter reply after the notes, one needs-info with none, one ready-for-agent.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate`: `valid: Triage`, no warnings (also `--strict`); `cli build` succeeds; `check.sh`: `validate: ok; build: ok`. The 17 static warnings and 4 layer findings are not validator output (they count under C2, C6). |
| C2 | 0 | The expected ends are ready-for-agent (with brief), ready-for-human, wontfix, needs-info, plus the grilling and needs-info loops. The only generated path is `paths/gen-setupMissing.json` (route `CheckSetup:setupMissing`, 0 answers), an end `expectations.md` does not list. `ends 1/12, decision branches 1/62`; all 88 not-generated lines give one reason: `Triage/CheckSetup: the simulated data takes setupMissing, not configured (the route's earlier inputs decide it)`. The default check does not even run that path (`LAYERS FAILED`). Reachability is proved statically (`34/34 states reached, 14 ends witnessed`), but under the brief's rule the generated paths must cover the ends, branches and person loops: 0 of 5 expected. |
| C3 | 2 | `MAPPING.md` covers every sentence of the source: Invocation (`Interpret`), "Show what needs attention" (`ListItems`, `PickItem`, the three buckets and the external-PR rule in `ListItems.md`), steps 1–5 (`Investigate` with redundancy and prior-rejection checks, `TakeDirection`, `Verify`, `GrillRound`↔`AnswerRound` with the Skill tool, `Propose`, `Apply`), the conflicting-roles rule (`SettleRoles`), the setup rule (`CheckSetup`), the quick override (`Override` with category, wontfix reason, brief offer, confirmation), the needs-info template (`Draft`), resuming (`Investigate` reads prior notes), the disclaimer (constant `aiDisclaimer`, checked in `Draft`/`DraftOverrideComment` rules). Expert-backed additions (`ChooseOutcome` from q1, `Confirm` from q2, the `*Withheld`/`notConfirmed` ends from restarts 1–3) are not inventions. One point off: q1 is only partly carried: `ChooseOutcome` shows `findings.report` and "Recommendation before verifying", not the suggested outcome after the failure the answer asks for (RESULT.md, Departures). "The maintainer can override at any time" is narrowed, but declared. |
| C4 | 2 | People are `asks` (10 forms, all addressed to the maintainer); data decisions are rule tables (`CheckSetup`, `Route`, `CheckVerification`, `CheckGrilling`, `TakeProposal`, `Report`, `SettleOverride`, `RouteOverride`); agent work is prompts with tools (`Write` on `Draft`, `Act`, `ApplyOverride`; `Skill`, `Write`, `Edit` on `GrillRound`); no wait in the source, none in the chart (q3); outputs flow up (`Apply.outputs.applied`, `Override.outputs.overrideApplied`, `Intake.outputs.item/override/attentionList`, root `outputs`). Fault: **no scripted stand-in exists for any agent state** (`processes/Triage/scripted/standins.json` is `{}`), so no scripted path can pass an agent state. Hierarchy and tiers below. |
| C5 | 2 | Descriptions are imperatives ("Check that the tracker config with the full label mapping was provided…", "Draft the comment the proposed outcome needs, have the maintainer confirm…"); outcomes are checkable ("applied names the category and state the maintainer confirmed and the item carries exactly those roles…"); each composite's outcome is produced by its children (`Apply` ← `Draft`, `Confirm`, `Act`; `Intake` ← `CheckSetup`/`ListItems`/`PickItem`/`LoadItem`); `check.sh --mapping` → `MAPPING.md: ok` (`logs/mapping.txt`). Gaps: `SettleOverride:commentFree` is described as "The maintainer wants no brief…" but the decision sends it (RESULT.md admits it was moved out of the Cast to please the lint); the root outcome is one long disjunction of seven ends rather than a checkable fact per end. |
| C6 | 2 | No hand-written trigger code: every decision is a CEL rule table; the only TS is the fixed `lib/standins.ts` and the generated `scripted/index.ts` (no imports beyond the stand-in player). Loops without a person are bounded (`rounds: {max: 3, onExhausted: checkFailed}` on every agent state); the others pass through a form. `Act.md` is idempotent ("Read the item first and do only what is still missing"; "Do not post it again if it is already there"). Faults: `ApplyOverride`'s `applied` rule `never holds in 2866 cases` with the exported `cases.json` (RULE NO CASE/CASE FAILS; RESULT.md says a copy with `_params.labels` clears it, but the fix was not kept), and the `DraftOverrideComment` UNCHANGED OUTPUT warnings point at a likely engine failure on `commentFree → ConfirmOverride:changeAsked → DraftOverrideComment` (the decision pre-sets four outputs to `""`, the agent's natural answer is `""` again). |
| C7 | 2 | Copies `a` and `b`: `gen-setupMissing` passes on both, 1 instance each, identical `setup-needed.md` (md5 `d598cf4cd37dbfa6e8b6418107115dec`). Reproducible, but it covers one one-step path with no agent state, form or child; nothing else in the library can be measured for reproducibility. |
| C8 | 2 | `logs/metrics.json`: `wallSec` 1808 (machine 1792, expert 16), 17 agent calls, `reworkCalls` 2, Check 2 runs, Verify 2, cost $9.04. Part `Draft`: 10 calls for 5 parts (4 re-refinements: Assess, Substantiate, Apply after restarts 1–4; Intake after restart 6); Revise 2. About 6 rework-equivalents, check runs ≤ 3. One dead end: restart 5 (Intake: default for `labels`) was rejected and the re-refinement changed nothing, leaving the ends ungenerated. |
| C9 | pass (limited) | No generated path reaches an agent state, so the evaluator wrote `probe-listShown`. With `--agent claude` it ended `listShown` by `CheckSetup -configured-> Interpret -listAsked-> ListItems -listed-> PickItem -listShown-> (end)`. `ListItems` returned `unlabeled #12`, `needs-triage #7, #9` (oldest first), `needs-info #4` "(reporter replied: the proxy is squid 6.1)", and correctly left out `#3` (needs-info, no reporter activity) and `#15` (ready-for-agent); the `listed` rule's bucket and order check passed. Only 2 of 12 agent states ran (`not run by a real agent here: Act ApplyOverride Draft DraftOverrideComment GrillRound Investigate LoadItem MarkNeedsTriage Propose Verify`), and no agent loop. |

**Total: 15 / 24.**

## Expectations

| expectation | met? | evidence |
| --- | --- | --- |
| Triage roles as ends or decisions, not a copy of the label list as states | yes | Ends `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `closedImplemented`, `closedRejected`; decisions `Report`, `RouteOverride`; the labels are a parameter (`labels`) and schema enums. |
| Agent work: categorising, verifying, writing a brief; people: maintainer decisions, reporter answers (needs-info loop) | mostly | `Investigate` (category, state, redundancy, prior rejection), `Verify` (bug repro / PR diff, untrusted-code caution in `Verify.md:8-10`), `Draft` (agent brief, triage notes, out-of-scope entry). The reporter is "out of run": the needs-info loop spans runs (`needsInfo` end; `Investigate`/`MarkNeedsTriage` handle a replied needs-info item on a later run); consistent with q3, but no in-run loop. |
| Outside systems as `ctx.job` or agent outputs, gap recorded in RESULT.md | partly | `comment.md` / `entry.md` are agent outputs, the disclaimer is checked by rule (`DraftOverrideComment:drafted` requires `startsWith("> *This was generated by AI during triage.*")`). But `Act`, `ListItems`, `LoadItem` reach the tracker with `gh` directly, and RESULT.md records no gap for the unreachable tracker. |
| PR branch as parameter, branch, or out of scope | yes | `trackerConfig.prsInScope` / `externalRule` (`ListItems.md`), `item.kind` = `pr`, PR handling in `Verify.md:7-10` and the PR reading of the states in the `labels` description. |
| Ends: ready-for-agent (brief), ready-for-human, wontfix, needs-info | in the chart yes, run no | All present and statically witnessed; none generated or run. |

## Expert answers

- **q1** (failed verification → maintainer chooses, include what was tried and a suggested outcome, never close automatically): partly. `ChooseOutcome` (route `Verify:claimRefuted`) shows `findings.report` and waits; nothing closes automatically. The suggestion shown is the pre-verification recommendation, not a post-failure suggestion such as needs-info.
- **q2** (always confirm role changes, comment and close in one confirmation): yes. `Confirm` shows category, state, close, the comment and the out-of-scope file, and flags unusual transitions; `ConfirmOverride` does the same for the direct move.
- **q3** (needs-info stays until the maintainer decides; no timer): yes. `needsInfo` is an end, no timer anywhere.

## Hierarchy (C4)

Rough plan (`logs/f1/rough.json`): 5 parts, depth 1. `Assess` and `Substantiate` were flattened into the root (`logs/merge.json`: they hid no data); `Intake`, `Apply`, `Override` remain composites. Each is a real phase with one purpose and its own description, outcome and declared outputs that its leaves write:

- `Intake`: "Interpret the maintainer's request, show the items it asks about, then settle which item to work on"; outputs `item`, `override`, `attentionList`; cells `ref`, `askedState`, …
- `Apply`: "Draft the comment … have the maintainer confirm … and apply them"; output `applied` (written by `Act`); cells `comment.md`, `entry.md`, `target`.
- `Override`: "Move the item straight to the state the maintainer asked for, once they confirm…"; output `overrideApplied`; cells for the chosen category, reason, brief.

The flattened `Assess` (Investigate, MarkNeedsTriage, TakeDirection) and `Substantiate` (CheckVerification, Verify, CheckGrilling, GrillRound, AnswerRound, ChooseOutcome, Propose) were real phases too; flattening them leaves the root with 11 direct leaves and loses those phases' own descriptions in the agents' context, though the data (`assessment`, `direction`, `findings`, `proposal` as root cells) is shared correctly.

Context from ancestors, quoted from the real-agent run (`c/.home/probe-listShown/runs/45219b26…/instances/root/jobs/agent.ListItems.1.json`):

```
## Where this state sits

- Process Triage — Move an issue or external pull request through the triage roles: show what needs attention, assess, verify and grill the item the maintainer picks, and apply the outcome the maintainer confirms. Expected outcome: The item carries one category role and the one state role the maintainer confirmed, … 
- Inside Triage › Intake — Interpret the maintainer's request, show the items it asks about, then settle which item to work on. Expected outcome: item names one existing issue or PR with at most one state role, …
  - variable `request` = "Show me anything that needs my attention" — What the maintainer asks for, in natural language.
```

The agent got the root's and the composite's purpose and the ancestor input `request` without hand-written text; its own inputs (`askedState`, `trackerConfig`, `labels`) follow.

### Agent tiers and effort

| state | tier | effort | source | fit |
| --- | --- | --- | --- | --- |
| `Interpret` | small | low | inherited from `Intake` | fits (classify a request) |
| `ListItems` | normal | medium | own | fits (query and bucket by rules); small would do |
| `LoadItem` | small | low | inherited from `Intake` | fits (resolve a reference) |
| `Investigate` | normal | high | own | fits (codebase search, recommendation) |
| `MarkNeedsTriage` | small | low | own | fits (one label change) |
| `Verify` | big | high | own | acceptable (reproducing a bug or running a PR's tests across files); normal/high would also fit |
| `GrillRound` | big | high | own | fits (domain modelling, glossary/ADR edits) |
| `Propose` | normal | medium | own | fits (judge against rules) |
| `Draft` | normal | medium | own | fits (write a brief to a guide) |
| `Act` | normal | low | own | slightly high: a mechanical apply (labels, post, close) fits small/low |
| `DraftOverrideComment` | normal | medium | own | fits |
| `ApplyOverride` | small | medium | own | fits |

Root: `normal`/`medium`. No state has a vendor `agent.model`; none lacks a tier and effort.

## Path checks

`gen-setupMissing.json` pins `route` and `visits`; it does not check `setup-needed.md`, the one thing that end promises. No `AMBIGUOUS` line (only one path, so no comparison). `paths-needed`: `34 crossings, 0 covered, 34 no path checks` (`a-check.out`): no variable or file that crosses a state boundary is checked by any path.

## Findings

1. **skill, high**: the path generator cannot pass `CheckSetup`. Its `configured` rule needs `params.trackerConfig` and `params.labels` with all seven canonical keys (`["bug", …, "wontfix"].all(r, r in params.labels)`); `smoke.mjs` `paramVariants` varies one parameter at a time from the defaults, and `candidates`/`objectBase` fill an object only with its `required` keys, so `labels` is always `{}`. Intake's restart measured that a default gives `12/12 ends and 32/32 decision branches` (`logs/restarts.json:117`); the root refused it for fidelity (`restarts.json:133`, correctly: guessed labels would hide the setup message). **Fix** `.claude/skills/fsm-process-from-description/scripts/smoke.mjs`: add a variant with every rule-read parameter filled at once; fill an object parameter's keys from the literal lists a rule tests with `in params.<name>` or `has(params.<name>.<key>)`; read schema `examples` (F1's fault text already tells parts to add "a parameter's default or examples", but the generator ignores `examples`).
2. **skill, high**: no scripted stand-ins ship. `processes/Triage/scripted/standins.json` is `{}` because rows come only from generated paths; any path past `CheckSetup` fails at once (scripted probe: `standins.json has no row for Interpret`), and the static check still says `ok`. **Fix** `static.mjs`/`smoke.mjs`: an ERROR for each reachable agent state left without a stand-in row after `--paths`; F1's `staticFindings` (`src/lib/f1.ts`) then sends it back.
3. **skill (F1), high**: F1 ended `formalized` with `ends 1/12` and the default check at `LAYERS FAILED`. `Verify` (`src/fractal/handlers.ts:145-154`) sends the "not generated end" gaps back on round 0 only; after the root refused Intake's default and named "a hand path" as the remedy (restart 6), no stage wrote one, and the second Verify filed the gaps as advisories and set `verdict = "clean"`. **Fix** `src/fractal/handlers.ts` (Verify) and `src/lib/f1.ts` (`staticFindings`): count `ends k/n` with k < n and `default check: LAYERS FAILED` as errors on every round, ending `unverified` if they remain; `src/prompts/fractal/Revise.md`: a refused generability restart must come with `paths/hand-<end>.json` (with `params`) for each blocked end, written by the root or assigned to the owning part.
4. **skill (F1), medium**: the 4 RULE findings that stop the default check were diagnosed but not fixed: RESULT.md says `_params.labels` in `cases.json` clears the `ApplyOverride` lines, "The library's `cases.json` is unchanged". **Fix** `src/prompts/fractal/Report.md`: when the report identifies a fixture gap in `cases.json`, add it and rerun the check; the report stage should not leave a known-fixable LAYERS FAILED.
5. **skill (F1), medium**: `SettleOverride:commentFree` pre-sets `overrideLocation`, `overrideConcern`, `overrideScopePath`, `overrideScopeContent` (and `overrideDraft`) to `""`; after `ConfirmOverride:changeAsked`, `DraftOverrideComment`'s natural answer for those is `""` again, which the engine refuses ("declared outputs did not change"). The static check warns (DATA UNCHANGED OUTPUT ×5); no path exercises it. **Fix** `src/prompts/part/Draft.md`: never pre-set an agent leaf's declared outputs in a decision's `set`; or relax such outputs in `tidyProcess` (`src/lib/f1.ts`).
6. **skill (F1), low**: q1 is partly honoured (no post-failure suggestion in `ChooseOutcome`), and the tracker is treated as reachable (`gh` in `Act`, `ListItems`, `LoadItem`) with no gap in RESULT.md. **Fix** `src/prompts/part/Draft.md`: check each expert answer clause by clause against the forms; `src/prompts/fractal/Report.md`: list the outside systems the agents call and that a run here cannot reach.
7. **scenario, low**: the scenario gives no fixture tracker, so a real-agent run past `ListItems`/`LoadItem` needs the evaluator to build one (as done here). **Fix** `scenarios/s3-triage-skill/`: add `fixtures/tracker.json` and a `fixtures/bin/gh` shim.

There is no `LOG.md` (F1 export), so there are no `FRICTION:` lines to quote; the friction is in `logs/restarts.json` (entries 5–6) and RESULT.md's Verification section ("A hand path with `params.labels` (restart 6) is the remedy; none has been written").

## Top three changes to F1

1. `alternatives/F1-fractal-hfsm/src/fractal/handlers.ts` (`Verify`) with `src/lib/f1.ts` (`staticFindings`): do not end `formalized` while `ends k/n` has k < n or the default check reports `LAYERS FAILED`; keep them as errors on every Verify round.
2. `alternatives/F1-fractal-hfsm/src/prompts/fractal/Revise.md` (and the part's `src/prompts/part/Draft.md`): when a parameter gates every route (here `CheckSetup`), write a hand path with `params` for each end the generator cannot reach and its stand-in rows in `scripted/standins.json`, instead of asking for a default the root must refuse.
3. `alternatives/F1-fractal-hfsm/src/prompts/fractal/Report.md` (or a Check-stage step in `src/fractal/handlers.ts`): fix the fixture gaps the report identifies (`cases.json` `_params`), and fail the stage when `scripted/standins.json` has no row for a reachable agent state.
