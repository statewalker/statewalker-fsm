# Evaluation: A4 / s3-triage-skill

Evaluator: a fresh sub-agent. Everything below was rerun on scratch copies (`…/scratchpad/eval/A4/eval/s3-triage-skill/{a,b,c}`), with the frozen skill-v23 scripts (`…/eval/s3-triage-skill/scripts`) and `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`. The session's own `logs/` and `.home/` were not used as evidence of passing.

## The runs

- **Copy a, full `check.sh a`**: finished, but slowly: 562 s in all. The shared generator's path step took most of it (`logs/check/shared-static.txt`: `paths 442724 ms; total 444911 ms`). No progress was printed for about 7 minutes after the `LAYERS:` line. The run passed past the 8-minute mark only because of the path runs and replays that followed, so it was not stopped. **Stall reproduced**: it is the same generator the session stopped after 10 minutes (`LOG.md`: "`static.mjs` did not finish step 7 … in 10 minutes"). For me it ended at about 7.4 minutes. Result: `validate: ok; build: ok`, `routes: ok (Triage 96 pairs, 46 covering routes)`, 6 layer-2 findings, 2 FLOW findings, `proof: Triage 6/12 ends`, and **29 PASS**: 17 generated `gen-*`, the 11 `own-*`, and `smoke`. There was one `AMBIGUOUS` line and no FAIL.
- **Copy b**: run by name. The 12 session paths gave 12 PASS. The 17 `gen-*` paths copied from a gave 17 PASS once `a`'s regenerated `scripted/standins.gen.json` was copied too. Without that file, 15 of the 17 failed or were `NOT ENDED`; see finding 4.
- **Copy c, real agent**: `check.sh c claude real-triage42`, started detached. Result: `PASS real-triage42 (readyForAgent)` in about 2.5 minutes, with 9 claude calls (Grill twice).

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes --strict` gives `valid: Triage` with no warning. `build` gives `Triage b9d4c756…`. |
| C2 | 3 | Every expected end has a passing path: readyForAgent (`smoke`, `own-moveSilent`, `real-triage42`), readyForHuman (`own-readyForHuman`, a PR), wontfix (`own-wontfixRejected`, `own-wontfixImplemented`), needsInfo (`own-needsInfo`) and needsTriage (`own-needsTriage`). The added ends also pass: shown, unchanged, unmatched, unconfigured, partlyApplied. Loops that a path runs: Decide→Grill→Answer→Grill→Decide (`smoke`, real path), Answer:stopped→Decide (`own-needsInfo`), Confirm:reconsidered→Decide (`own-wontfixRejected`), Gather:revise (`smoke`). **Only proved by the layers**: `checkFailed`, `failed` and the revise loops of the other agent states (`unproved: 37 of 96 pair(s)`). The generators produced none of the four main ends. Every main end and the Grill and Confirm loops show `not generated … (Triage/Mode: the simulated data takes toTriage, not toMove)`, so the generators cover only the side ends: unconfigured, unmatched, shown, unchanged, partlyApplied and needsTriage. |
| C3 | 3 | MAPPING.md accounts for every source step, and the chart matches it. The steps: buckets and the pick, Read and the conflict flag, Gather (redundancy and prior-rejection checks), Recommend, "Wait for direction", Verify (bug or PR), Grill with GLOSSARY/ADR edits, the quick override with its confirmation, and the brief question when there was no grilling. The outcomes of step 5 have one writer each (Brief, Notes, Refuse in its three variants, Progress), and Post applies them. The disclaimer is a constant that the rules check. The PR delta is `prsInScope`, `externalRule` and `kind`. Added ends are `unchanged` (declined forms), `unmatched` and `partlyApplied` (tracker refusal); each is listed in RESULT "Assumptions" with its reason. The reporter's reply is not waited for: the run ends at `needsInfo`, and a later invocation takes it up. That is justified by the source's "Resuming a previous session" and stated in MAPPING. Two owner questions settled the verify-or-skip order (`logs/owner-1.json`). |
| C4 | 3 | The maintainer has 7 `asks` (Pick, Conflict, Direct, Decide, Answer, AskBrief, Confirm). Data decisions are tables: Configure, Mode, Resolve, Check, Dispatch, Finish. Agent work is 11 prompts with stand-ins (`scripted/standins.json`). `Write` is given to the states that write files (Gather, Grill, Brief, Notes, Refuse). Post writes the `.out-of-scope` entry through Bash. Child processes are not needed: one item per run, and the source has no parallel work. The hierarchy is six phase composites (Find, Inspect, Evaluate, Discuss, Settle, Write); each has a description, an outcome and declared outputs that its leaves write (Evaluate: files + 8 vars; Write: comment.md, rejection.md). The **agent tiers** are listed below; all fit their work. The real Grill prompt's "Where this state sits" carries the root's description and parameters and the Discuss phase's description. It also carries the inherited `item`, `kind`, `title`, `report` and `direction`, quoted below. |
| C5 | 3 | Descriptions are imperatives ("Show the maintainer the recommendation and wait for their direction."). Outcomes are checkable ("category and target hold the maintainer's direction, direction their remarks."). Each event names one fact. MAPPING "Goals" ties each composite outcome to its children. Nit: `Check:namedDirectly — "The mode read move."` copies the description of `Mode:toMove` and does not name the fact (a direct move must be confirmed). |
| C6 | 3 | There is no trigger or handler code: tables only, which is alternative A's design. `scripted/index.ts` only binds `play(...)` from the copied `lib/standins.ts`. Every revise loop is bounded (three calls, two for Post), and the Grill loop has a person in it. Every rule reads only declared inputs (`validate --strict` clean). |
| C7 | 3 | On a and b, all 29 traces are identical once ids and times are normalized (`29 / 29 identical traces`). The final files of every home (data/*.md, world `.server/state.json`, the repo and docs files) match after normalization: `0 of 29 differ`. There are no children. |
| C8 | 2 | `LOG.md`: 2 direct validate attempts and 8 check.sh runs, 3 of them stopped. There was one dead end: 10 of 27 minutes in a static check that never finished, after which the session wrote paths by hand against the skill's "write no path files by hand". Wall time 1546 s, $6.62 (`logs/metrics.json`). |
| C9 | pass | `PASS real-triage42 (readyForAgent)`. The route matches the path: `… Verify -confirmed-> Discuss > Decide -grillAsked-> Grill -asked-> Answer -answered-> Grill -settled-> Decide -decided-> … Brief -written-> Post -applied-> Finish -readyForAgent->`. |

**Total: 23 / 24.**

### Agent states, tier and effort

| state | tier / effort | own or inherited | fit |
| --- | --- | --- | --- |
| Interpret | small / low | own | classification with clear rules: fits |
| Discover | small / low | own | list query and bucket rules: fits |
| Read | small / low | own | read and map labels: fits |
| Gather | normal / medium | root | exploring the codebase and a concept-level redundancy search: fits (big would also be defensible) |
| Recommend | normal / medium | root | judging against rules: fits |
| Verify | normal / medium | root | reproducing a bug or checking out a PR and running tests: fits |
| Grill | big / high | own | domain modelling and ADR/GLOSSARY edits: fits |
| Brief, Notes, Refuse | normal / medium | root | writing against a template: fits |
| Post | small / low | own | mechanical tracker commands: fits |

No state uses a vendor `agent.model`, and none lacks a tier.

### "Where this state sits" (C9 run, `c/.home/real-triage42/runs/*/instances/root/jobs/agent.Grill.1.json`)

> - Process Triage — Move issues and external pull requests of a tracker through a small state machine of triage roles, with the maintainer deciding. A pull request is an issue with attached code: same roles, same states. Expected outcome: When an item was applied: it carries exactly one category label and one state label …
>   - variable `repo` = "…/world/repos/tally" — The folder of the project's checkout.
>   - variable `tracker` = "acme/tally" — The issue tracker, owner/name: every gh command names it with -R.
> - Inside Triage › Discuss — Report the verification to the maintainer, grill the request into shape when it needs fleshing out, and take their decision. Expected outcome: target is the outcome the maintainer decided; …
>   - variable `item` = 42 … variable `report` = "On a scratch copy at 396bff7, `node src/cli.js ledger.json --format csv` … `toCsv` drops the last line via `lines.slice(0, -1)` …" … variable `direction` = "The commas in project names need a decision before anyone starts."

### C9: what the agents wrote

- `comment.md` starts with the disclaimer and follows AGENT-BRIEF.md. It has 11 acceptance criteria, and they carry the grilled decisions: RFC 4180 quoting only where needed, LF line endings, and the header alone for an empty ledger.
- The fake tracker's `log.jsonl` shows one `comment`, the labels `now:["type:bug","triage:agent-ready"]` and no `close`, which matches the outcome.
- The checkout gained an untracked `docs/adr/0002-csv-quoting.md` (`git status: ?? docs/adr/0002-csv-quoting.md`), which the brief itself notes. The source asks for ADR updates inline, so this is expected. It is left uncommitted, as RESULT says.
- Read probed `gh pr view 42` first, and the fake refused it (`"op":"refused"`), as the Read prompt instructs. That cost nothing.

### Path checks

- `AMBIGUOUS own-shown`: its checks also pass on `gen-shown-2`, which adds the `Pick:reask` loop. It needs `"visits": {"Pick": 1}`.
- `own-partlyApplied` checks only the route. Nothing pins `notice` or `missing`, the fact that makes this end distinct: what the tracker refused.
- `own-moveSilent` checks only the route. It does not check that no comment was posted (`"fixtures/.server/log.jsonl": ["!\"op\":\"comment\""]`). That fact is what makes it distinct from `smoke`, which also ends at readyForAgent.
- The real path pins the tracker log, which is good. `own-wontfixImplemented` pins `kbPath == ""`, and `own-unmatched` pins `notice`. Both are good.

### Contested layer findings (checked)

The session contested these in RESULT.md, and I agree with all of them: no run can take these routes. Each is a weakness of the generated cases, not of the chart.

- `SET FAILS` on Gather, Grill and Post: the generated cases omit required outputs.
- `GAP` on Resolve: the cases use `target=""`, which no route sets.
- `FLOW UNSET` on Grill: the witness goes through `Mode:toMove` and then `Confirm:reconsidered`, which needs `mode=="triage"`.

The shared generator also reports 7 `ERROR RULE CASE FAILS` on the session's own `processes/cases.json`, with `event=absent` in every one. For example, `Grill: case "a round of questions": expected asked, got revise (event=absent; questions=absent …)`, although the case gives `"outputs": {"event": "asked", …}`. The layer-2 run in `layers.mjs` accepts the same cases. The two checkers read the case format differently; see finding 3.

## Findings

1. **skill, high: the shared generator stalls for minutes with no output and no limit.**
   - Evidence: my full `check.sh` took 562 s, and 443 s of that was the shared generator's `paths` step. The session lost 10 minutes to it and stopped it twice.
   - Session's log: "FRICTION: the shared generator (`scripts/shared/smoke.mjs`) prints no progress and check.sh gives it no time limit, so a full `check.sh <work>` could not be finished". Also: "FRICTION: `static.mjs` did not finish step 7 (the smoke path) in 10 minutes on this chart … The skill gives no limit and no way out."
   - Fix: in `scripts/check.sh`, run `shared/check.sh --static --paths` under a budget (`CHECK_GEN_LIMIT`, default about 120 s) and fall back to the session's paths with a `GENERATORS TIMED OUT` line. In `scripts/shared/smoke.mjs` and `static.mjs`, print one progress line per end or loop. In SKILL.md and `reference/testing.md`, say that `check.sh <work> <names…>` skips the generators and when to use it.
2. **skill, high: the witness and generator walk chains events that contradict each other, so the main ends are never generated.**
   - Evidence: `not generated end needsInfo/readyForAgent/readyForHuman/wontfix (Triage/Mode: the simulated data takes toTriage, not toMove)`. The proof is stuck at 6/12, and 24 loops and branches are not generated, because the shortest route chains `Interpret:itemAsked` with `Mode:toMove`.
   - Session's log: "FRICTION: the proof line stays at 5 or 6 of 12. The covering routes chain `Interpret:itemAsked` with `Mode:toMove`, which contradict on `mode` … `cases.json`, the remedy testing.md names, cannot help an agent state that has stand-in rows."
   - Fix: in `scripts/static.mjs` and `scripts/shared/smoke.mjs`/`witness.mjs`, when the data walk breaks at a decision, try the next covering route, or back up to the latest agent or form step that can send a different event, instead of stopping on the shortest route. Seed agent outputs from stand-in rows whose `when` matches the walked data, including variables set earlier (`view` for Discover).
3. **skill, medium: the two case checkers disagree on `processes/cases.json`, and the generated cases omit required outputs.**
   - Evidence: `shared/static.mjs` reports `CASE FAILS … (event=absent …)` on cases that carry `outputs`, while `cases.mjs` (layer 2) accepts them. Layer 2's generated cases leave out outputs that a state declares as required, and fill enums with `""`. Every resulting `SET FAILS` or `GAP` line had to be contested by hand.
   - Session's log: "FRICTION: layer 2 reports `SET FAILS` for agent outputs left out of a case although the state declares them required, and `GAP` for empty text where every route sets an enum value. Hand cases do not remove these lines."
   - Fix: make `scripts/shared/cases.mjs`/`static.mjs` read a case's `outputs` the way `scripts/cases.mjs` does, and generate only cases that hold every required output and the enum values that the routes in set. Say in `reference/testing.md` that a `SET FAILS` line on a required output disappears this way.
4. **skill, low: `scripted/standins.gen.json` is a hidden dependency.**
   - SKILL step 4 does not list it. Session's log: "FRICTION: SKILL step 4 lists `lib/standins.ts` and `scripted/index.ts` but not `scripted/standins.gen.json` … `validate` fails (P6) before the first `check.sh` writes it."
   - The `gen-*` paths depend on its regenerated rows: on copy b, without them, 15 of 17 `gen-*` paths ended FAIL or `NOT ENDED (waits on nothing: Triage/Evaluate/Direct)`.
   - Fix: list the file in SKILL.md step 4 (`{}` at first). Have each generated path record the digest of the rows it needs, and make check.sh print `STALE GENERATED PATH` when they are missing, instead of a confusing wait.
5. **skill, low: no check for a file that must not exist.**
   - Session's log: "FRICTION: testing.md gives `"!text"` for "absent", but a file that was never written fails that check as `missing`; there is no check for "this file must not exist"."
   - Fix: add `"files": {"rejection.md": null}` (or `"!exists"`) to `scripts/trace.mjs`, and document it in `reference/testing.md`.
6. **skill, low: paths can pass without pinning the fact that makes them distinct.**
   - Evidence: `own-shown` is AMBIGUOUS, and `own-moveSilent` and `own-partlyApplied` check only their routes (see "Path checks").
   - Fix: in `reference/testing.md`, ask that every path sharing an end with another pin its distinct fact: no comment in the tracker log for a silent move, `notice` for partlyApplied, and `visits` against loops. Make the `AMBIGUOUS` check also compare session paths that share an end.
7. **scenario, low**: `expectations.md` lists "the reporter's answers (needs-info loop)" under people. The source resolves that through a later invocation ("Resuming a previous session"), not an in-run wait. The expectations should say that either is acceptable.
