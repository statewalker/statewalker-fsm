# Evaluation: B3 / s3-triage-skill (alternative B, the hybrid)

Evaluator: fresh context. Everything below was rerun on copies with a frozen copy of the skill's scripts:
`/tmp/claude-0/s/447329204693/scratchpad/eval/B3/s3-triage-skill/{scripts,a,b}`, `FSM_CLI=…/wt3/packages/fsm.process/scripts/cli.mjs`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes` → `valid: Triage`, also with `--strict`, rc 0, no warning; `cli build processes --home <tmp>` → `Triage 74e9fd6f…` rc 0. check.sh: `validate: ok; build: ok`, `routes: ok (Triage 110 pairs, 54 covering routes)`, `cases: ok (29 table leaves, 32705 cases)`. |
| C2 | 3 | `check.sh a` and `check.sh b`: **46 PASS** each, no FAIL / NOT ENDED / REFUSED (47 path files; `real-grill-to-brief` runs only with an agent, PASS in C9). Every end the expectations name has a passing path: ready-for-agent with brief (`grill-to-brief`, `confirmed-reported`, `grilled-twice`, `override-no-brief`), ready-for-human (`pr-for-human`, `override-comment-changed`), wontfix as `alreadyImplemented` (`already-implemented`, `override-why`, …) and `rejected` (`rejected-enhancement`, `not-confirmed`, `override-rejection-changed`), needs-info (`thin-report-notes`, `override-notes-changed`), plus `needsTriage`, `shown`, `unconfigured`, `cancelled`, `checkFailed` (`gather-bound`), `failed` (`tracker-missing`). Loops: grilling repeated (`grilled-twice`), clarification (`clarified-listing`, `gen-shown-3`), comment sent back to each writer (`override-*-changed`), unusual move refused (`unusual-refused`). `branches: 24 decision branches, 24 taken by a path`. |
| C3 | 3 | MAPPING.md:7-37 maps every section of the source (setup/label mapping, invocation, the three buckets, pick, conflicting roles, steps 1–5, quick override, needs-info template, resuming); MAPPING.md:39-63 places every remaining sentence (disclaimer as root constant, PR deltas in prompts, external-PR filter, one-category-one-state rule, "flag unusual transitions"), `disable-model-invocation` declared out of scope as a runtime setting (MAPPING.md:63). Added states are marked `(engine)` with the sentence they serve (`Clarify`, `Route`, `NextStep`, `Kind`, `AskWhy`, `Settle`); `cancelled` is the one end for declines the source does not name. The needs-info → needs-triage return is an end plus "the third bucket" of the next run (MAPPING.md:104), declared. Nothing invented. |
| C4 | 2 | People are `asks` (9 forms); every decision is an events table (no trigger code); agent work is 13 prompts with stand-ins (`scripted/standins.json`) and `Write`/`Bash`/`Edit`/`Skill` where they write; outside systems are fakes (`fixtures/bin/gh` + `.server/log.jsonl`, `fixtures/repos/shop`). Hierarchy: `Listing`, `Evaluation` › `Grilling`, `Outcome` are real phases, each with description and outcome; `Listing`, `Evaluation`, `Grilling` declare `outputs` their leaves write. **Gap:** `Outcome` (process.fsm.json:2449) declares no `outputs`: `Apply`'s record (`itemLabels`, `commentUrl`, `itemState`, `savedEntry`, the only evidence of what the tracker now holds, named by MAPPING.md's `checkFailed` goal) does not flow up. Tiers (own or inherited from the root `normal/medium`, process.fsm.json:13): Interpret small/low, ShowAttention small/medium, ShowRole small/low, Look small/low, Gather normal/high, Recommend normal/medium, Verify normal/high, Grill big/high, WriteBrief / WriteNotes / WriteClosing / WriteRejection normal/medium, Apply normal/low. All fit; `Apply` (mechanical `gh` posting of a ready comment) would fit small/low; no vendor `agent.model`. Agent context comes from the ancestors (quote below), not hand-written text. |
| C5 | 3 | Descriptions are imperatives ("Check that the claim holds up…", "Draft the triage notes…"); outcomes checkable (Evaluation: "category and target are the roles the maintainer directed, … findings.md holds the context, verification.md what a verification found, decisions.md what a grilling settled"); each event description names one fact (`Look:conflicting` "read an item with several state roles", `Verify:insufficientDetail` "found too little detail to verify the claim"). MAPPING.md "Goals" names the producing children of each composite's outcome. |
| C6 | 3 | No trigger or handler code (0 `trigger`/`handler` in process.fsm.json; `lib/standins.ts` imports only JSON). Agent loops are bounded by `rounds` (3; `Apply` 2, onExhausted `checkFailed`, shown by `gather-bound`); the unbounded loops (`Clarify`, `ConfirmChange:commentSentBack`, `Grill`/`Answer`) each go through the maintainer. Optional outputs are `required: false` and guarded with `has()` (e.g. `Apply:applied` rule). `Apply`'s prompt is idempotent ("If a comment with the text of comment.md is there already … do not do it twice"). |
| C7 | 3 | Copies a and b: the same 46 PASS lines (`diff` empty); per path, identical `route:`, `visits:`, `children:` and `vars:` lines (paths normalised) and identical md5 of every file in each run's `instances/` (decisions.md, verification.md, comment.md, …); no children in this library. |
| C8 | 2 | LOG.md: 4 direct `validate --strict` runs (LOG.md:9,10,36,37), 1 send-back from the reviewer (metrics.json `reworkCalls: 2`, `designTurns: 2`); one stopped `--static --paths` run "on a library since changed … (its report was never read)" (LOG.md:15) and a private, modified copy of the scripts to time and split `--paths` (LOG.md:19,39). Wall 3166 s (no expert wait), Design 1559 s, Check 1309 s, $11.93. |
| C9 | pass | `check.sh a claude real-grill-to-brief` (stdin open) → `PASS real-grill-to-brief (readyForAgent)`; all 9 agent states on the route ran with `claude` (`ShowAttention ShowRole WriteClosing WriteNotes WriteRejection` not on it). |

**Total: 22 / 24.**

## C9: what the agents wrote

Route: `Setup -configured-> Interpret -itemNamed-> Look -itemRead-> Route -triage-> Evaluation > Gather -> Recommend -> Direct -> NextStep -verify-> Verify -confirmed-> Direct -> NextStep -grill-> Grilling > Grill -asked-> Answer -grillingStopped-> Grill -settled-> Direct -> NextStep -apply-> Transition -usual-> Outcome > Kind -brief-> WriteBrief -> Confirmation -act-> Apply -applied-> Settle -readyForAgent->`.

- `verification.md`: "**Verdict: confirmed.** … cartTotal at 9, 10 and 11 pieces of price 100 gave **900, 1000, 990** … `lineTotal` applies the discount only when `quantity > BULK_QUANTITY`": the bug in the fixture, reproduced on a clone.
- `decisions.md`: `## Decisions` per-cart-line counting and the term **bulk discount**, plus `## Open` listing the two questions the maintainer left unanswered as unconfirmed recommendations (the maintainer ended the round, `enough: true`).
- the project: `GLOSSARY.md` line 3 `- **Bulk discount**: 10% off a cart line of ten or more pieces, counted on each line separately.` (the source's "updating GLOSSARY.md inline").
- `comment.md` opens with `> *This was generated by AI during triage.*`, `## Agent Brief` with current/desired behaviour, key interfaces, acceptance criteria, out-of-scope assumptions.
- tracker log (`world/.server/log.jsonl`): one `comment` on #42 carrying the disclaimer, one `label` `["bug","agent-ready"]`, no `close`. Four `refused` lines before it (`pr view 42`, an unknown JSON field `authorAssociation`, `gh api`): the fake's narrower surface cost the agent a few probes, no harm.

Ended as expected.

## "Where this state sits" (C9 run, `jobs/agent.Grill.1.json`, model claude-opus-5-6, effort high)

```
## Where this state sits

- Process Triage — Triage the issues and external pull requests of a project: show what needs attention, or take one item through evaluation, or move it at the maintainer's word. Expected outcome: The item carries exactly one category role and one state role, …
  - variable `repo` = "acme/shop" — The repository on the issue tracker, as gh -R takes it.
  - variable `project` = "<home>/world/repos/shop" — The path of the project's checkout.
  - variable `trackerConfig` = "…/issue-tracker.md" — … whether external PRs are a request surface, who is external.
  - variable `labels` = {"bug":"bug","enhancement":"feature",…} — The tracker's label for each canonical role.
  - variable `agentBriefGuide`, `outOfScopeGuide` …
- Inside Triage › Evaluation — Evaluate one item with the maintainer: gather its context, recommend, verify the claim, grill the request, until the maintainer's direction stands. Expected outcome: …
- Inside Triage › Evaluation › Grilling — Flesh the request out with the maintainer, a round of questions at a time. Expected outcome: decisions.md holds what the maintainer settled, and the project's glossary and ADRs follow it.
```

The agent gets the repository, checkout, tracker config and label mapping from the root's inputs and its phase from the two composites: the context it needs, none of it hand-written in the prompt.

## Expectations

| expectation | verdict |
| --- | --- |
| roles as ends/decisions, not the label list as states | met: ends `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `alreadyImplemented`, `rejected` (wontfix split by *why*), chosen by `Settle`; labels are a parameter and a root constant |
| agent work: categorise, verify, brief; people: maintainer, reporter (needs-info loop) | met for the agent work (`Recommend`, `Verify`, `WriteBrief`) and the maintainer (9 forms); the reporter is out of run, `needsInfo` an end and the reply a new run (MAPPING.md:104,114), declared, which the expectation's "needs-info (waiting/closed)" allows |
| outside systems as jobs/agent outputs, gap recorded | met: `comment.md` carries the disclaimer, `Apply` posts it through a fake `gh`; RESULT.md "Outside resources" says the fakes and that `AGENT-BRIEF.md`/`OUT-OF-SCOPE.md` were written here |
| the PR branch | met: `itemKind` (issue/pr) from `Look`, deltas in `Gather`/`Verify`/`WriteBrief`/`NextStep`; path `pr-for-human` |
| ends ready-for-agent (brief), ready-for-human, wontfix, needs-info | met, all with passing paths |

## The path checks

- check.sh prints `AMBIGUOUS why-declined: its checks also pass on gen-cancelled-2, gen-cancelled-5`: its checks are `route ["AskWhy:cancelled","!Apply"]` and `forms {"why":"#45"}`, which any path declining `AskWhy` passes. RESULT.md:23 says of the trial paths "28 of 28 pass, none ambiguous": true of the 28 alone, false of the library as kept (the generated paths came later).
- check.sh: 4 `NEEDED` crossings no path checks where used: `foundRoles` (Look → ResolveConflict), `questions` (Grill → Answer), `wantBrief` (AskBrief → Kind), `out-of-scope.md` (WriteRejection → ConfirmChange).
- Several hand paths pin only two route steps and the end (`conflict-declined`, `direction-declined`, `unusual-refused`; `tracker-missing` one step): distinct by end and first refusal, not vacuous, but they do not rule out an extra loop.
- The generated paths pin route, visits and vars (e.g. `gen-cancelled-8`: 9 route steps, 6 vars), but their `params.request` is "Let's look at #42" while their stand-in rows make `Interpret` return `overrideAsked`: the scripted data contradicts the start parameters, so the path does not show what a request does.
- Not covered by any path (the layers list 35 of 110 pairs no trace takes): `revise`/`failed`/`checkFailed` of most agent states. Covered statically only, as RESULT.md "Not run" says.

## Findings

1. **skill (medium)**: `reference/tables.md`'s example (its first JSON block, `Draft`) still declares the rule-checked `amount` and `proposal.md` as required outputs. Session, LOG.md:42: "FRICTION: tables.md's own example keeps an agent's rule-checked file and variables required, while the engine fails a visit that leaves one unwritten before any rule or `rounds` applies; following the example gives finding C6." It cost a send-back (RESULT.md "Review, round 1", C6). Fix: in tables.md make the example's `amount` and `proposal.md` `"required": false` with `has(outputs.amount) && …` / `"proposal.md" in files && …` in the rule, and say beside it "an output the state's own rule checks is optional, else a forgotten write fails the visit instead of being sent back".
2. **skill (medium)**: `reference/testing.md` line 49 says "`_params` sets start parameters" without its shape. LOG.md:25: "FRICTION: testing.md says "`_params` sets start parameters" without saying that they are keyed by the process name (`{ "_params": { "Triage": { … } } }`, as a comment in cases.mjs shows). Found by reading cases.mjs." (9 static errors, LOG.md:13). Fix: give the shape inline, `"_params": { "<Process>": { … } }`.
3. **skill (medium, scripts)**: `scripts/static.mjs` (`--paths`) reports every missing primary end as "Triage/Route: the simulated data takes triage, not quickOverride", although it did generate quickOverride routes (`gen-cancelled-6..11` take `Route:quickOverride`); it found no way through `ConfirmChange:changeApproved → Apply → Settle`, and the triage way needs `Direct`'s answers. The reason misled the session (RESULT.md "Paths the generator did not make") and 6 of 9 ends were left to trial paths. LOG.md:29: "FRICTION: `check.sh --static --paths` prints nothing until it ends and takes minutes here … it tries the shortest route only and finds no other way to six of the nine ends." Fix: report the step that refused on the last route tried, print progress per target, and seed the search from the hand paths' routes (testing.md already says it uses their params; use their answers too).
4. **skill (low, scripts)**: `--static --smoke` ignores `fixtures/smoke-params.json` while `--paths` reads it (LOG.md:27, "FRICTION: `check.sh --static --smoke` takes start parameters only from `paths/` …"). Fix: in `static.mjs`/`witness.mjs` read the same parameter sources for `--smoke` as for `--paths`, in testing.md's order.
5. **skill (low)**: generated paths carry params that their stand-in rows contradict (`gen-*.json` request "Let's look at #42", Interpret stand-in `overrideAsked`). Fix: in `static.mjs`, when a generated route needs an agent event the params' sample request does not suggest, write a request from the hand path whose route shares that event (here "Move #43 to …"), or mark in the path file that the request is a placeholder.
6. **skill (low)**: `reference/tables.md` "Hierarchy" asks for composite `outputs`, but neither the validator nor `--static` flags a composite (`Outcome`) whose leaves write variables no later state reads and that declares none, so a record like `Apply`'s stays inside. Fix: a `COMPOSITE OUTPUT` warning (dataflow.mjs already has the name) when a composite's leaf writes an agent output that is not declared on the composite and is not read inside.
7. **engine (low)**: the session's working directory was switched mid-turn (LOG.md:23, "FRICTION: the working directory was switched from the work folder to `packages/fsm.process` during the turn"). Not the skill's; note for the hybrid's Design launcher.
8. **scenario (low)**: expectations say "people: … the reporter's answers (needs-info loop)" but also accept needs-info as an end "(waiting/closed)"; say which one is wanted, or that either is fine when declared.

## The hybrid

Expert answers: none: `metrics.json` `questionRounds: 0`, no `logs/shell/r<n>-form.md`; nothing to honour.

Top three changes that would have raised the score:

1. **Check.md / Verify.md: make `AMBIGUOUS` and `NEEDED` count.** The shell's full check printed `AMBIGUOUS why-declined` and 4 `NEEDED` crossings, yet the reviewer passed (`### Review Verdict: pass`) and RESULT.md still says "none ambiguous". In `alternatives/B-hybrid/processes/Hybrid/prompts/Check.md` quote the `NEEDED` lines of the full check too; in `…/prompts/Verify.md` say that each `AMBIGUOUS` path and each unchecked `NEEDED` crossing is a C2 send-back defect, and that a RESULT.md claim contradicted by `check/summary.txt` is a finding.
2. **Design.md: do not run `--static --paths` in the design turn.** The shell runs it (Check stage 670 s and 639 s, `CHECK_JOBS=2`); the session also ran it twice plus once in three parts with a private modified copy of the scripts (LOG.md:15,18,19,39), the dead end that cost C8. In `…/prompts/Design.md` step 2 say "the shell runs `--static --paths` and hands you its report on a send-back; run only `--static` and your trial paths", and in `…/prompts/Check.md` raise `CHECK_JOBS` for `--paths` (the full check already runs in parallel).
3. **Shell: send the generator's "not generated" list back before the review, and rerun the trial paths together with the generated ones.** The design session saw its 28 trial paths alone (no ambiguity) and the generated ones only through the shell; the combined set is where `why-declined` became ambiguous. In the Check stage (`…/prompts/Check.md`, and the Check→Design transition in `…/processes/Hybrid/process.fsm.json`), route a full-check `AMBIGUOUS` or `FAIL` line straight back to Design as a code finding, without spending a review round.
