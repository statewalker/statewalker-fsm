# Evaluation: A3, s4-code-review-skill (skill A, v22)

Evaluator: fresh context. Everything below was rerun on copies under
`/tmp/claude-0/s/950942491383/scratchpad/eval/A3/eval/s4-code-review-skill/` (`a/`, `b/`), with the frozen scripts
copy `…/scripts` (skill v22) and `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`.
`.home/` and `logs/check/` were removed from the copies before the runs.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `logs/check/validate.txt` (both copies): `valid: AxisReview, CodeReview`, no warning (`--strict`); `build.txt`: both processes hashed. A plain `cli validate processes` also prints `valid: AxisReview, CodeReview`. |
| C2 | 3 | Every end and loop of `expectations.md` has a path that passes on a fresh home (table below). One path in `paths/` fails: the generated `walk-unconfigured` (`FAIL walk-unconfigured (expected unconfigured, got reported)`), the same end that the hand path `user-unconfigured` passes. The skill's script causes that failure (finding 1), so it does not count against coverage. |
| C3 | 3 | Every stage of the source is in `MAPPING.md` and in the chart: CheckStart (tracker, fixed point), AskFixedPoint, PinFixedPoint (rev-parse, diff non-empty, log), FindSpec in the source's order (issue, path, file; `process.fsm.json:258` checks the order), AskSpec (loop or none), FindStandards (CODING_STANDARDS/CONTRIBUTING must be on the list, `:355`), ReviewAxes in parallel, Aggregate side by side. The two sentences that conflict ("Spec sub-agent will skip and report" against "skip the Spec sub-agent and note this") are resolved and recorded. The extra ends are allowed: `cancelled` covers a declined fixed point, `incomplete`, `checkFailed` and `childFailed` are bounds or engine ends, and `unconfigured` follows "tell the user to run …". Nothing is invented, and no sentence is dropped without a reason. |
| C4 | 2 | Correct: the forms are `asks` (`AskFixedPoint`, `AskSpec`); the decisions are table rules (`CheckStart`, `PickAxis`); the two axes are one child process spawned twice, keyed by `axis` (`:376-387`), and they really ran at the same time (C9 history: `root.1 start 190154991Z`, `root.2 start 190154991Z-000001`); each axis has its own agent state and prompt; the smell baseline is in `AxisReview/prompts/ReviewStandards.md:8-31`; Bash/Read are declared, and Write where `report.md` is written; the child's result reaches the parent through shared `reports/<axis>.md` and `summaries/<axis>.md`. Gaps: (1) the hierarchy is a flat root of 9 states with no phase composite. A composite was refused with D5 and the skill allows that, but the agents see only the root and ReviewAxes, so the 9-state root is what chart.md warns about. (2) `ReviewAxes` reads `specRef`, `specText` and `standards` in its spawn without declaring them, which breaks tables.md ("every state declares its reads") in order to obey children.md. The session flagged this itself. (3) The badRef and emptyDiff paths are told apart only by stand-in rows matched on the path's own name (`standins.json`, `"path": {"matches": "^(gen-badRef)$"}`) while both pass `fixedPoint: "main"`; the rows that key on real input (`no-such-branch`, `HEAD`) are never played by any path. (4) The tiers are mostly right but FindSpec and FindStandards are borderline (list below). |
| C5 | 3 | Descriptions are imperatives ("Confirm that the fixed point resolves…", "Ask the user where the spec is.", "Have each axis reviewed at the same time…"). Outcomes are checkable ("review.md holds the Standards report under ## Standards…"). Each event description states one fact ("The check found the diff empty."). MAPPING.md §Goals ties each root outcome to the states that produce it. `PickAxis`'s outcome ("axis read as standards or as spec") is thin but checkable. |
| C6 | 3 | No trigger or handler code: tables only. The only `.ts` files are the fixed stand-in player and `scripted/index.ts` (`play("…")`). Loops without a person are bounded (`rounds: { max: 3, onExhausted: "checkFailed" }` on every agent state). The spawn key is fixed (`item` over `["standards","spec"]`). There are no increments. The AskSpec loop is unbounded on purpose because a person is in it and can answer `none`. |
| C7 | 3 | `check-a.txt` and `check-b.txt` are identical apart from timings. Per path, the instance counts match (e.g. gen-reported 3, user-asked 2: the Spec child is not spawned, gen-badRef 1), and so do the `review.md` and `setup-needed.md` hashes (smoke `8bb37d4b…`, user-asked `0b0c2f53…`, gen-reported `0472e06d…`, user-unconfigured `47c30895…` in both). |
| C8 | 2 | LOG.md shows 2 direct validates and 9 check.sh runs in about 19 min (`metrics.json`: 1107 s, $4.23). There were two dead ends. Check 1 spent about 5 of its 6 minutes on a generated path that had no `repo` and waited for its limit. A takeover of `walk-unconfigured` was overwritten on the next run and is still left failing. The session also tried `CHECK_LIMIT=60`, which permissions refused. |
| C9 | pass | `check.sh a claude real-shop` → `PASS real-shop (reported)`, agents `ReviewStandards.1, ReviewSpec.1, FindSpec.1, FindStandards.1, PinFixedPoint.1: claude`, under a minute. |

Total C1–C8: **22 / 24**.

### C2: which expected ends and loops are run, which only proved

| expectation | run by (PASS on rerun) | only proved |
| --- | --- | --- |
| report written (`reported`) | smoke, gen-reported, user-asked, real-shop (C9) | |
| failed early, bad ref (`badRef`) | gen-badRef (stand-in matched by path name, not by a bad ref) | |
| empty diff stops early (`emptyDiff`) | gen-emptyDiff (same caveat) | |
| no spec → Spec review skipped | user-asked (1 child; `review.md`: "No spec available: the Spec review was skipped."), gen-incomplete-3/-4 | |
| ask for a missing spec, loop until given or declined | user-asked (`AskSpec:specNamed → FindSpec:notFound → AskSpec:noSpec`), gen-incomplete-2 (named → found), gen-incomplete-3 (re-ask, then decline) | |
| fixed point asked (and re-asked) | user-asked (`AskFixedPoint:reask`), walk-cancelled (decline) | |
| `unconfigured` | user-unconfigured | (walk-unconfigured FAILs) |
| `incomplete` | gen-incomplete-1…4 | |
| `checkFailed`, `failed`, `childFailed`, agent `revise` except FindStandards and ReviewStandards | | `proof.md` / "unproved … each on a covering route" (9 + 2 pairs) |

### Expectations

- Sequence (pin, ask if absent, fail early, find spec, ask, standards, two reviews in parallel, aggregate): met (`transitions`, `process.fsm.json:28-56`).
- Parallelism (two children at once, each an agent state with its own prompt, smell baseline reaches Standards): met. The C9 job for `ReviewStandards` contains "Refused Bequest" and not the spec's text (`grep -c 'Gift wrap costs'` → 0).
- Skipping the Spec review is a branch: met. `forEach` filters out `spec` when `specRef == ""` (`:377`).
- No merge or rerank: met. `Aggregate` is a `write` that concatenates the two reports (`:416`).
- Git read by an agent with Bash/Read declared: met (`agent.tools` on PinFixedPoint, FindSpec, FindStandards and both reviewers).
- Ends, report written and bad fixed point: met (badRef runs only with a path-named stand-in).
- Empty diff, no spec, ask-for-spec loop: met.
- Repository as a start input used by prompts and stand-ins: met (`repo` parameter, required; prompts use `git -C "<repo>"`; stand-ins key on `repo` `/notes$`; fixtures build `repos/shop` and `repos/notes`).

### Agent states: tier and effort

| state | tier / effort | from | fits? |
| --- | --- | --- | --- |
| CodeReview/PinFixedPoint | small / low | root (`process.fsm.json:6`) | yes: three git commands with clear rules |
| CodeReview/FindSpec | small / low | root | borderline: it fetches through a tracker workflow it must read and judges whether a file "matches the feature". normal/low would fit better. The real run did well. |
| CodeReview/FindStandards | small / low | root | borderline: it must open candidates and judge whether they state coding rules. The real run listed `docs/errors.md` correctly. |
| AxisReview/ReviewStandards | normal / medium | AxisReview root (`AxisReview/process.fsm.json:6`) | yes: judging against rules |
| AxisReview/ReviewSpec | normal / medium | AxisReview root | yes |

No state uses a vendor `agent.model`. C9's history confirms `claude-sonnet-5-6` for `normal`. For the scripted runs it notes "no model for the tier small" for the scripted adapter.

### "Where this state sits" (C9 run, `.home/real-shop/runs/<run>/instances/root.2/jobs/agent.ReviewSpec.1.json`, `outcome.call.prompt`)

```text
## Where this state sits

- Part of the process CodeReview — Review the diff between HEAD and a fixed point along two separate axes, and report them side by side. Expected outcome: When the review ran, review.md holds each axis's report under its own heading, …
- Started by its state CodeReview › ReviewAxes — Have each axis reviewed at the same time, by a reviewer of its own. Expected outcome: Each axis reviewed has its report and its summary in the run's shared data, reports/<axis>.md and summaries/<axis>.md; …
- Process AxisReview — Review the diff along one axis and publish the report. …
  - variable `axis` = "spec" — The axis to review.
  - variable `repo` = "…/.home/real-shop/world/repos/shop" — …
  - variable `diffCommand` = "git diff main...HEAD" — …
  - variable `commits` = ["2405115 Add gift wrap to the cart (closes #12)"] — …
  - variable `sources` = ["#12"] — …
  - variable `sourceText` = "Gift wrap for an order\n\nA customer can have an order gift wrapped.\n\n- Gift wrap costs 4 euros per order, …" — …
```

The context comes from the ancestors' descriptions and the child's inputs, with no hand-written goal. The Standards job shows `sources = ["CODING_STANDARDS.md","CONTRIBUTING.md","docs/errors.md"]` and no spec, so the two contexts stayed apart.

### C9: what the agents wrote

`review.md` has `## Standards` (9 findings: thrown string in place of `Error`, money variables without `Cents`, exported functions with no comment, no test, the unrelated discount as a judgement call, "Possible Mysterious Name: `x2`" as a smell and a judgement call) and `## Spec` (3 findings, each quoting its spec line: no check for digital-only orders, the `WELCOME` discount as scope creep, wrap charged per item and not per order). It ends with one summary line giving each axis's total and worst issue. This matches the outcomes and the fixture's planted faults. No agent loop was taken (no send-back), and no form or bad ref was met.

### Path checks

- `AMBIGUOUS smoke: its checks also pass on gen-reported`: the session generated both and left both, so one of them checks nothing new.
- `gen-badRef` and `gen-emptyDiff` pin only the route. They differ from `gen-reported` only through stand-ins that match the path's name, so the check proves the chart's routing and not the reading of a bad ref or an empty diff. The stand-in rows `fixedPoint: "no-such-branch"` and `"HEAD"` show how input could tell them apart, but no path plays them.
- `user-asked` pins enough: route, visits, `vars.specRef == ""`, and the `review.md` text "No spec available". `real-shop` pins `files` from the fixture's faults ("Error", "digital"). `user-unconfigured` pins `setup-needed.md`.
- `smoke.json` passes `repo: "$FIXTURES"`, which is not a git repository. It works only with stand-ins.
- In my copies the layer-2 run printed `RULE GAP CodeReview/Aggregate: 4 of 5 cases match no rule …` (4934 cases). The C9 rerun of the same chart did not (9669 cases), and neither did the session's run (9678 cases). The finding depends on the case sample (finding 5).

## Findings

1. **skill, high.** The generated `walk-<end>.json` cannot be taken over, and the placeholder value breaks "parameter absent" decisions. In `scripts/static.mjs:406-413` (v22 copy), `covered` holds only the smoke's end and the `gen-*` ends: hand paths (`user-*.json`, a taken-over `walk-*.json`) are ignored, and `walk-<end>.json` is written again even after the session deleted `"generated"`. Separately, `pathFor` turns a case's empty string into `"Smoke test: …"` (`:260-263`), so `walk-unconfigured` takes `ready` where it should take `unconfigured` and can never pass. testing.md:21 meanwhile says "Never leave a failing path in `paths/`". FRICTION: "testing.md says to take a failing generated path over by deleting `"generated"`. For `walk-<end>.json` this does nothing: static.mjs writes it again… `walk-unconfigured` can never pass." **Fix:** in static.mjs, add every non-generated `paths/*.json` `expect` to `covered`, and never overwrite a `walk-*.json` that lacks `"generated": true`. Keep a parameter the route's case leaves empty or absent as it is, and do not replace it with placeholder text, when a `when` on that route tests `has(params.x)` or `trim(params.x) == ""`.
2. **skill, medium.** Required parameters left out of generated paths stall a run for the whole limit. FRICTION: "a required start parameter with no default (`repo`) is left out of a generated path … the CLI refuses the run ('parameters.repo is required'), and check.sh does not see the refusal: it waits the whole 300 s and reports 'no end'". This cost about 5 minutes of check 1. **Fix:** in `scripts/check.sh` or `trace.mjs`, report a CLI start refusal at once as `REFUSED: <message>`. Make the generator take a required parameter it cannot fill from the first hand path, or from `$FIXTURES` when fixtures exist, and say so in `reference/testing.md` (step 8), including that only parameters read as `params.x` in a `when` are varied.
3. **skill, medium.** Scripted paths for agent-decided ends match stand-ins on the path's name. In the generated stand-in rows, `when: {"path": {"matches": "^(gen-badRef)$"}}` makes `gen-badRef` and `gen-emptyDiff` pass with `fixedPoint: "main"`, the same input as `gen-reported`. So the paths prove routing and not that real input leads to those ends, and the hand rows keyed on input (`no-such-branch`, `HEAD`) are dead. **Fix:** in `reference/testing.md` and `reference/agents.md`, when a hand stand-in row keyed on an input exists for an end, have the generator use that row's input in the path's `params`, and add a "dead stand-in row" warning. Otherwise tell the session to write a `user-<end>.json` whose params drive the row (for example `fixedPoint: "no-such-branch"`).
4. **skill, medium.** Two reference rules contradict each other on spawn inputs, and the READ BEFORE WRITE warning cannot tell noise from real gaps. FRICTION: "tables.md says every state declares its reads as `inputs`, children.md says a spawning state must not declare material one child must not see." Also: "READ BEFORE WRITE prints the same warning whether or not the rule leading to the reader requires the value. Four of the five were noise, one was a real gap." **Fix:** in `reference/tables.md`, add the exception: a spawning state reads per-child material in `spawn.parameters` without declaring it, and the checker treats spawn reads as declared. In the data-flow check, suppress the warning when the event rule on the route into the reader tests the variable (`size(outputs.x) > 0`, `trim(outputs.x) != ""`).
5. **engine, low.** Layer 2's case sampling is not deterministic. The same chart gave 4934 cases and a `RULE GAP` on `Aggregate` (whose rule tests the file the state's own `write` produces) in two runs, and 9669 cases with no gap in the next. **Fix:** seed the case generator, so the count and findings repeat. Evaluate a handler state's `write` before its event rules, so a rule on its own output is not reported as a gap.
6. **skill, low.** The skill reference text disagrees with the scripts. testing.md:36 says `expect` is `"wait"` or `"reask"`, but `cases.mjs:19` takes `"WAIT"`, and an agent state's send-back is `"revise"`. FRICTION: "testing.md names the expectations `"wait"` and `"reask"`; the scripts want `"WAIT"`…". Version labels are also mixed (SKILL.md says v22, check.sh's comments say v20). **Fix:** align testing.md with `cases.mjs` (`"WAIT"`, `"revise"`) and bump the version strings in `scripts/check.sh`. Also say in testing.md that check.sh rewrites `scripted/standins.json` (gated `gen-*` rows, reformatted).
7. **skill, low.** Flat roots get no guidance after D5. chart.md asks to group a root of more than about 8 states, but D5 refused the only candidate (`FindSpec` and `AskSpec`), which left 9 flat states. FRICTION: "the only candidate pair (`FindSpec`, `AskSpec`) was refused. Kept nine flat states". **Fix:** in `reference/chart.md`, give an example of a phase composite that passes D5 (a "Prepare" phase holding PinFixedPoint, FindSpec, AskSpec and FindStandards, whose cells `specHint`, `specRef` and `specText` stay local and only its outputs flow up). Otherwise state that a root of up to about 10 states with this many cross-cutting cells is acceptable.
8. **scenario, low.** `expectations.md` does not say whether the bad-ref and empty-diff ends must be reached from real input (a ref that does not resolve) or may come from a stand-in. Saying it would make the C2 judgement for these ends unambiguous.
