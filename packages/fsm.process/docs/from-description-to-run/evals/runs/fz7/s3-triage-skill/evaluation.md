# Evaluation: fz7 / s3-triage-skill (Formalize run that ended `checkFailed`)

This run exported only `logs/`. Formalize stopped in its Paths child before Verify and Report, so there is no `MAPPING.md`, `RESULT.md`, `processes/` or `paths/` here. To score C1–C7 and C9, the library as the run left it was taken from the run home, `fzi/fz7/s3-triage-skill/home/runs/4be3da53…/instances/root.9/data/out/` (the Paths child's copy: the chart, prompts, stand-ins, paths and fixtures). It was copied to `eval/s3-triage-skill/{a,b}`. Checks ran with `frozen-fz7`'s CLI and a copy of its `check.sh`.

## Why it ended `checkFailed`

The Formalize root ran Read, Model (one round of 19 expert questions, all answered), Draw (Chart ×2, ChartTexts ×2) and Make/Build. Its Paths child (`root.9`) then failed its own check three times, and `rounds` gave `checkFailed`. That ended the whole run (history step 48: `checkFailed`, reason in `shared/failures/paths.md`).

1. **The check demanded a path that cannot exist.** CheckPaths (`formalize/processes/Paths/handlers/main/paths.ts:483-487`) flags every form leaf whose rule tests a field value (`!= ""`) and demands a path answering it "blank or invalid" with `<State>:reask`. `ResolveRoles` (`roleChosen`: `forms.resolveRoles.value.state != ""`) and `GiveDirection` (`directed`: `forms.giveDirection.value.state != ""`) both make `state` **required** and an **enum** of the five state roles. So a blank answer is `REFUSED` by the schema before any rule reads it, and every allowed value is taken by a rule: no re-ask can happen. The dead `!= ""` tests come from Chart's own example rule (`formalize/processes/Formalize/prompts/Chart.md:45`: "each rule testing a field's value (`trim(forms.f.value.name) != ""`) gets a `message`"). The lint ignores the schema.
2. **The agent diagnosed it and nothing listened.** On rounds 2 and 3, WritePaths returned `chartFault`. Root.9's history: "The check asks for a blank or invalid answer (a reask) to Triage/ResolveRoles and Triage/GiveDirection, but no such path can exist. Both forms make `state` required and limit it to the five state roles, so a blank value is REFUSED by the schema …". Its fix was "set ResolveRoles.roleChosen `when` to `forms.resolveRoles.status == \"answered\"` …". But `chartFault` is read only in Publish (`paths.ts:66`). CheckPaths kept answering `revise` with the same impossible demand until the third round ended in `checkFailed`, and the chart fault never reached Chart. The reason text even repeats each demand twice ("no path answers Triage/ResolveRoles's form … ; no path answers Triage/GiveDirection's form …; no path answers Triage/ResolveRoles's form …").
3. **The time went into WritePaths call 1**: 13:05:44 → 13:24:21, 1117 s of the 34.8 machine minutes, near its 20 min timeout. Its own check runs hit the agent's command limit ("The check on 13 paths hit my command time limit with no output, so I'll run a single path first", with gaps of 609 s and 324 s between progress lines). Rounds 2 and 3 took 89 s and 52 s.

## Scores (library as left in the run home)

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes`: `valid: Triage`. `check.sh a` and `check.sh b`: `validate: ok; build: ok`. |
| C2 | 2 | Both copies: 20/21 scripted paths `PASS`. `FAIL sendback-grill (route Grill:questionsAsked: not found after AnswerGrilling; visits Grill: 3, expected 4; visits AnswerGrilling: 1, expected 2)` is the generated send-back of Grill. Every expected end passes: ready-for-agent with a brief (`grill-repeat`, `override-no-brief`, `sendback-write-agent-brief`), ready-for-human (`grill-after-finding`), wontfix (`already-implemented`, `rejected-enhancement`, `override-rejected-bug`), needs-info (`attention-needs-info`), needs-triage (`grill-redirected`), the declines, setupMissing, answered. But the set as shipped does not pass, and four `AMBIGUOUS` lines pair hand paths with their generated sendback-* twins (answered/sendback-answer-request, attention-needs-info/sendback-read-item, grill-repeat/sendback-write-agent-brief, rejected-enhancement/sendback-verify-claim). |
| C3 | 2 | The chart covers the source: roles conflict → `ResolveRoles`; mapping missing → `setupMissing`; the attention buckets with `[PR]`/`[issue]` and the external-PR filter (`ListAttention` outcome); triage steps 1–5 (GatherContext with redundancy and prior-rejection checks and prior triage notes, Recommend, GiveDirection "wait for direction", VerifyClaim for bug, PR and enhancement, CheckShape/Grill/AnswerGrilling, Apply with five comment writers); the override with confirm, flag of unusual transitions and the brief question (`briefWaived`); the disclaimer in all five comment prompts; the PR as `intent.prsInScope`/`kind`; a fake `gh` tracker. Lost point: no MAPPING.md or RESULT.md (the run never reached Report), so the trace from source to chart and the recorded outside-system gap (an expectation) are missing. |
| C4 | 2 | Primitives: `asks` for the maintainer, CEL decisions (CheckRoles, RouteItem, CheckResult, CheckShape, RouteOutcome, RouteEnd), agent prompts with stand-ins and `Write`/`Bash` where needed, a fake tracker in `fixtures/`. Tiers: InterpretRequest, ListAttention, ReadItem, ApplyOutcome and WriteProgress are small/low; AnswerRequest, PlanOverride, Recommend, WriteAgentBrief, WriteHumanBrief, WriteTriageNotes and WriteWontfixComment are normal/medium; GatherContext is normal/high; VerifyClaim and Grill are big/high. These fit: Grill edits GLOSSARY.md/ADRs, and VerifyClaim reproduces or runs tests across the code. None sets `agent.model`. Hierarchy: better than fz6 (4 composites: Attention, Override, Evaluate, Apply, each with an outcome and outputs, against 24 root leaves then). But the root still holds 12 states, and the intake (CheckSetup, InterpretRequest, RouteRequest, ReadItem, CheckRoles, ResolveRoles, RouteItem: one purpose, "know the request and the item") is not a composite. "Where this state sits" of WriteAgentBrief (path `grill-repeat`) shows Apply's inputs with values: "Inside Triage › Apply — Apply the outcome: write its comment, then set the roles … Every posted comment starts with the AI disclaimer. … variable `direction` = {"category":"enhancement","state":"ready-for-agent","grill":"yes",…}". |
| C5 | 2 | Descriptions are imperatives and outcomes checkable ("direction.state is the state role to apply, unless the maintainer declined"); one fact per event. Lost point: the dead conditions `value.state != ""` (with a re-ask `message`) on required enum fields describe a refusal that cannot happen. There is no MAPPING.md Goals tying each outcome to its children (the lint: "MAPPING.md: missing or empty"). |
| C6 | 3 | No trigger or handler code (`processes/Triage/` holds only the chart, prompts, `scripted/` and `lib/standins.ts`); CEL tables only. The loops without a person in them are bounded (`rounds.max` 3); the Grill loop goes through the maintainer. |
| C7 | 3 | `a` and `b`: the same 21 path lines and the same AMBIGUOUS lines; route and visits lines identical (same md5); 76 final data and shared files identical by hash. |
| C8 | 0 | The run gave up: `end: checkFailed` after 2085 s machine time (2148 s wall less 63 s expert wait = 34.8 min) and $6.90. It made 18 agent calls, `reworkCalls` 5 (among the repeats: Chart ×2, WritePaths ×3), and never reached Verify. Baselines: skill i17 22/24 in 22.5 min; fz6 20/24 in 25.5 min at $7.68. |
| C9 | fail | `check.sh a claude real-grill`: `FAIL real-grill (expected readyForAgent, got failed)`. ReadItem (small/low, haiku-5-5) found `gh issue view 20` failing with "no git remotes found" and returned "the agent left outputs missing: item.json". The cause is the fixture: `fixtures/bin/gh` is mode 0644 (written by Paths through the engine's file writes), so the real `/usr/local/bin/gh` ran instead of the fake tracker. As a diagnostic, after `chmod +x` on copy `b`: `PASS real-grill (readyForAgent)`, with Grill ×2, GLOSSARY.md and ADR 0001 changed and ADR 0002 added (all uncommitted, as the expert answered), and item #20 labelled `[enhancement, ready-for-agent]` with a disclaimer-led agent brief. |

**Total: 17 / 24. C9: fail (as delivered; it passes with the fake `gh` made executable).**

## Expert answers (19)

The chart honours each one that could be checked:
- `states:other-request`: AnswerRequest then `answered`.
- `states:verify-when`: VerifyClaim after every direction except already-implemented.
- `states:verify-result`: ReviewFinding.
- `states:condition:CheckShape`: the agent judges, and the maintainer's grilling wish wins.
- `states:outcome-after-grilling`: AnswerGrilling may redirect.
- `states:condition:ConfirmOverride`, `states:override-outcome`, `states:condition:PlanOverride`: PlanOverride flags `wontfix` → elsewhere.
- `gap:conflict:I60+I21+I72`: `briefWaived`.
- `outside-repo-writes`: "Leave the changed files uncommitted" in Grill.md.
- `cast:who-is-grilled`: AnswerGrilling is the maintainer's.

None is overridden.

## Findings

See `evaluation.json`.
