# Evaluation: A1 / s3-triage-skill (skill v20)

Evaluator: fresh context. Everything below was rerun on copies under `/tmp/claude-0/s/950942491383/scratchpad/eval/A1/eval/s3-triage-skill/` (`a`, `b`: scripted; `c`, `d`: real agent) with a frozen copy of `alternatives/A-skill/skill/scripts` and `FSM_CLI=packages/fsm.process/scripts/cli.mjs`. The session's `real-run/` copy (with `"timeout": "30m"` added) was **not** used: C9 was run on the delivered chart.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `logs/check/validate.txt`: `valid: Triage` (strict, no warning); `build.txt`: `Triage 46399da0…`; check.sh: `validate: ok; build: ok` |
| C2 | 1 | 2 of the 4 expected ends run by a path (see below) |
| C3 | 2 | every source stage present; one narrowing against the source's order |
| C4 | 2 | right primitives and tiers; flat hierarchy (18 leaves on the root, one composite) |
| C5 | 3 | imperative descriptions, checkable outcomes, one-fact events; `Goals` in `MAPPING.md` assigns each fact |
| C6 | 3 | tables only, no code; every agent loop bounded by `rounds`; person loops only |
| C7 | 3 | `a` and `b` identical: ends, routes, final `vars`, data files, `world/` |
| C8 | 3 | 1 direct validate, 9 check.sh, ~17 min; the one dead end is the harness's |
| C9 | pass | delivered chart, after patching the harness in the scratch copy only; it failed before the patch (harness fault) |

Total C1 to C8: **20 / 24**.

## C1 Valid and built: 3

`check.sh a` → `validate: ok; build: ok`, `routes: ok (Triage 87 pairs, 43 covering routes)`, `cases: ok (22 table leaves, 8397 cases, 21 from cases.json)`. (RESULT.md reports 19449 cases. The session's own last full run, `logs/08-check.txt`, also says 19449. The frozen scripts generate fewer. This is a script difference, not a chart fault.)

## C2 Every path runs: 1

Rerun on `a` and on `b`: `PASS conflict-rejected (rejected)`, `PASS override-unusual (alreadyImplemented)`, `PASS smoke (readyForAgent)`. `real-brief` passes with the real agent (C9).

| expected (expectations.md) | how it is shown |
| --- | --- |
| ready-for-agent (with brief) | **run**: `smoke` (scripted), `real-brief` (claude). Both check `comment.md` for the disclaimer and the brief |
| wontfix | **run**: `override-unusual` (already implemented, quick move), `conflict-rejected` (rejected enhancement, with `out-of-scope.md` and the `kbPath` link) |
| ready-for-human | **proof only**, and that proof cannot happen (below) |
| needs-info (waiting/closed) and the reporter's needs-info loop | **proof only**, and that proof cannot happen. The loop is modelled as the end `needsInfo` plus a new run (bucket 3 of the listing). The `notesAt`/`replyAt` rule of `Discover` is exercised by smoke and by the real run, where #44 is listed and #45 and #49 are not |
| grilling loop (Grill ↔ Answer, Settle → Grill) | run by smoke and by the real run |
| other ends (`unconfigured`, `unmatched`, `shown`, `cancelled`, `checkFailed`, `partlyApplied`, `failed`, `needsTriage`) | layers only |

`logs/check/proof.md` marks all 13 ends as proved. Every proof past `Apply` uses `Interpret:specific ✓ → … → CheckRoles:override ✓ → CheckMove:rolesOnly ✓ → Apply:applied ✓ → Finish:readyForHuman ✓`. That route is impossible for two reasons:
- `specific` sets `mode = "session"` (process.fsm.json, Interpret `set`), and `override` needs `vars.mode == "override"` (process.fsm.json:366).
- `rolesOnly` needs `outcome == "needs-triage"`, and `Finish:readyForHuman` needs `outcome == "ready-for-human"`.

The session found this and contested it (RESULT.md "Contested", FRICTION 1 and 2). So ready-for-human and needs-info are each backed by a rule case, and no route through either has been run or soundly proved. 2 of 4 expected ends = ½ → 1.

## C3 Fidelity: 2

`MAPPING.md` covers every element of the source:
- the disclaimer (constant, checked by `Draft`'s table);
- the label mapping, with `Setup`'s `unconfigured` end and `notice.md`;
- the router `Interpret`, with the four invocation examples, including "What's ready for agents" as `view`;
- the three buckets, the `[PR]`/`[issue]` tag and the external-only filter (`Discover`, `Present`);
- the conflict flag (`CheckRoles`, `ResolveConflict`);
- Gather's two checks, Recommend, "Wait for direction" (`Direct`), Verify, Grill and Answer (glossary and ADRs inline);
- every outcome variant of step 5, wontfix split three ways;
- the quick override: trust after the flag, confirm, skip grilling, ask about a brief;
- the needs-info template;
- resuming from prior notes;
- the unusual-transition flag (`CheckMove`, `ConfirmUnusual`).

The PR branch appears as `kind` and `prsInScope`, with the PR deltas in the prompts. The out-of-scope sentences give their reasons. The added forms `Settle` and `Answer` serve "Grill (if needed)" and "a round of questions at a time", and the assumptions table records them. Neither counts as an invention.

One point off: `Direct` sends a direction to wontfix or needs-triage straight to `CheckMove` without verification ("a wontfix or needs-triage is applied now", process.fsm.json:499). The source's step 3 comes before step 5 for every evaluated item. Only the "already implemented" case is told to jump to step 5. Skipping verification for a rejected wontfix or for needs-triage is a narrowing the source does not make. It is recorded as an assumption, but it is not out of scope for the source's own runtime.

## C4 Right primitives: 2

- **People** are `asks`: Pick, ResolveConflict, Direct, Settle, Answer, ConfirmUnusual, AskBrief and ConfirmMove, each with a decline route.
- **Data decisions** are tables: Setup, CheckRoles, CheckMove, Finish, and Present's composed `write`.
- **Agent work** is 9 prompts, each with a stand-in in `scripted/standins.json`. States that write files have `Write`. Grill also has `Skill`, as the source asks. Discover, Inspect and Interpret return variables only.
- **Outside systems**: the tracker is a `gh` fake (`fixtures/bin/gh`, `.server/`). `Apply` acts on it, and RESULT.md records the gap ("Outside resources and their fakes").
- No children, and none are needed: one item per run. The source has no waits.

**Hierarchy (the fault).** The root holds 18 states directly. `Show` (Discover, Present, Pick) is the only composite. It has a description, an outcome and an `overview.md` output, but the `item` its leaf `Pick` writes goes to a root cell and is not a declared output. The source has clear phases with one purpose each, and none is a composite:
- an evaluation phase: Gather, Recommend, Direct, Verify, Settle, Grill, Answer, whose outcome is "the outcome is chosen, with what was learned";
- an apply phase: CheckMove, ConfirmUnusual, AskBrief, ConfirmMove, Draft, Apply, Finish.

As a result, each agent call gets only the root's context. Quoted from the C9 run, `d/.home/real-brief/runs/2b14a8d0…/instances/root/jobs/agent.Grill.1.json`:

> ## Where this state sits
>
> - Process Triage — Move an issue or pull request of the project's tracker through the triage roles, as its maintainer asks and decides. Expected outcome: The item carries exactly one category role and the state role its maintainer chose, with the comment that outcome asks for, closed when it is a wontfix. When only a listing was asked for, overview.md lists the items. When the label mapping is missing, notice.md says how to set it up. When nothing could be acted on, the tracker is untouched.
>   - variable `request` = "Show me anything that needs my attention" — What the maintainer asked for.
>   - variable `repo` = "acme/notes" — …
>   - variable `checkout` = "…/world/repos/notes" — The absolute path of the project's code.
>   - …

The same section appears in smoke's `agent.Verify.1.json`. All other context is hand-declared per leaf. For example, `briefGuide` and `outOfScopeGuide` are declared on `Draft` and not on the root. This follows the skill: chart.md:9 says "Do not group by topic or phase alone". See finding 3.

**Tier and effort per agent state.** The root sets `normal`/`medium` (process.fsm.json:6). No state has a vendor `agent.model`. The models served in the C9 run are read from the job records.

| state | tier / effort | work | verdict |
| --- | --- | --- | --- |
| Interpret | small / low (own, :160) | classify the request | fits |
| Discover | small / medium (own, :230) | query and filter the tracker by rule | fits |
| Inspect | small / low (own, :332) | resolve the item, read its roles | fits |
| Gather | normal / medium (root) | read the item and code, redundancy search | fits |
| Recommend | normal / medium (root) | judge category and state | fits |
| Verify | normal / medium (root) | reproduce a bug, apply a PR diff and run tests | fits; acceptable |
| Grill | normal / medium (root) | domain questions, glossary and ADR edits | acceptable; its domain-modelling side could justify big/high |
| Draft | normal / medium (root) | write a brief or notes against a template | fits |
| Apply | normal / low (own, :955) | gh commands with clear rules, read back | slightly over-tiered; small/low would do |

In C9 these became haiku for small, sonnet for normal.

**Path checks.** No `AMBIGUOUS` lines. Each path pins what makes it distinct:
- `override-unusual`: the route `ConfirmUnusual → ConfirmMove`, `!Gather`, `!Grill`;
- `conflict-rejected`: `ResolveConflict`, `reconsidered`, `!Verify`, `out-of-scope.md` containing "Prior requests", `comment.md` containing `.out-of-scope/sync.md`;
- `smoke`: the bucket headings in `overview.md`;
- `real-brief`: the fake tracker's log (a comment on #42, `agent-ready`, no close).

`override-unusual` has no `files` check on the comment saying where the feature lives. That is a small gap.

## C5 Goals and events: 3

- Descriptions are imperatives: "Check that the tracker's label is known…", "Query the tracker…", "Wait for the maintainer's direction…".
- Outcomes are checkable: "items holds every matching item with its number, kind, bucket…", "As read back from the tracker: rolesNow holds exactly…".
- Each event names one fact.
- `MAPPING.md` Goals (lines 120–128) names the child producing each fact of the root's and Show's outcomes, and the ends each holds at.
- Minor: `Finish`'s `rejected` is `"when": "true"` (process.fsm.json:985). Its description says "The outcome read wontfix-rejected", but it catches any outcome. Today it is safe only because the forms' enums allow nothing else.

## C6 Code: 3

There is no trigger or handler code, as v20 asks: `scripted/index.ts` only names stand-ins. The rules read their declared inputs (`validate --strict` clean). Every agent has `rounds` (3, Apply 2) with `onExhausted`. The unbounded loops (Grill↔Answer, Settle→Grill, ConfirmUnusual→Direct) each contain a person. `cases: ok` reports no nondeterministic or impure rule.

## C7 Reproducible: 3

`a` and `b` were run one after the other. The `run … ended`, `route:` and `vars:` lines match after normalising the paths. The data files match:
- smoke: GLOSSARY.md, comment.md, context.md, grilling.md, overview.md, recommendation.md, verification.md;
- override-unusual: comment.md;
- conflict-rejected: comment.md, context.md, out-of-scope.md, recommendation.md.

`diff -rq` of each `world/` shows no difference. Every run has one instance (no children) in both copies.

## C8 Effort: 3

From LOG.md:
- validate: 1 direct (`logs/01-validate.txt`, the step-2 run);
- check.sh: 9 (2 mapping, 2 static, 2 full, 1 dry, 2 real);
- wall time: 16:00:01 → 16:16:50.

`metrics.json`: 1028 s, $14.01, 121.9k output tokens. The one failed attempt (real run 1, `logs/07-check-claude-real.txt`) was the harness's fault. The session diagnosed it in about 1.5 minutes and worked around it. Taking over the smoke path was a reasoned departure, not a dead end.

## C9 Real agent: pass (after a harness fix)

1. **Frozen scripts as given**, `check.sh c claude real-brief` on the delivered chart (no `real-run/` timeouts): `NOT ENDED  real-brief (expected readyForAgent; waits on nothing: Triage/Show/Discover)`. The cause is a harness fault: `agent.Discover.1.json` had status `started`, and `trace.mjs:282` counts only `["pending", "blocked", "running"]` as live.
2. **Scratch copy patched** (`"started"` added to that list, in my copy only), `check.sh d claude real-brief`: `PASS real-brief (readyForAgent)`, about 3 minutes, all 9 agent states run by claude, $0.43 across 10 calls. Route: `Setup → Interpret:show → Discover → Present → Pick → Inspect → CheckRoles:evaluate → Gather → Recommend → Direct:verify → Verify → Settle:grill → Grill:asked → Answer → Grill:shaped → Settle → CheckMove:comment → Draft → Apply → Finish:readyForAgent`.

What the agents wrote, checked against the outcomes:
- **`overview.md`**: #41, #42, #43, #46 [PR], and #44 (reporter replied after the notes). #45, #47 and #49 are left out, as the reply rule asks.
- **`verification.md`**: starts "**Confirmed:** `search Milk` finds nothing … because `searchNotes` in `src/notes.js` lower-cases the title but not the query". It shows the reporter's commands, run on `scratch/notes`.
- **`grilling.md`**: nine decisions. Two are marked "not answered separately; follows from plain text matching, ADR 1". They are inferred, not given by the maintainer; the session saw the same in its own run.
- **`GLOSSARY.md`** in the checkout: one line changed ("…when the title holds it, ignoring letter case.").
- **`comment.md`** and the tracker log: one comment on #42, starting with the disclaimer, holding an Agent Brief with acceptance criteria and out of scope. Then `{"op":"edit","number":42,"add":["type: bug","agent-ready"],"remove":["triage"]}`. No close, and no write to any other item.

## Findings

1. **skill, high**: `scripts/trace.mjs:282` misses the job status `started`. Its "waits on nothing" test kills every real-agent run whose agent is quiet for 6 s. Reproduced here on the delivered chart (NOT ENDED at Discover); it passes once `"started"` is added. The session hit it in Grill: "FRICTION (most serious): `check.sh` stops a working real agent. `trace.mjs waits` treats job statuses `pending`, `blocked` and `running` as active, but the engine writes `started` … Did instead: ran a copy (`real-run/`) with a 30 minute `timeout`". **Fix:** add `"started"` to the list in `scripts/trace.mjs`. Better, treat any non-terminal status (not done, failed or cancelled) as live. Also make the message name the harness, not the state.
2. **skill, high**: `scripts/static.mjs` builds the generated smoke path and every route in `proof.md` from events alone. It ignores the `set` variables that guard later rules. Here that gives an impossible smoke route and 7 of 13 unsound "proofs" (`Interpret:specific` → `CheckRoles:override`; `rolesOnly` → `Finish:readyForHuman`). `SKILL.md:61` and `reference/testing.md:3` say "Write no path files by hand", so this leaves ready-for-human and needs-info unshown. The `FLOW UNSET` findings have the same blindness. FRICTION 1: "the generated smoke path cannot happen … Any process with a router and shared steps, the shape `shapes.md` recommends, meets this." FRICTION 2: "`proof.md` 'proves' 13/13 ends, but seven of its routes … hold that impossible step". FRICTION 3: "`FLOW UNSET` gives five findings on routes a rule excludes". **Fix:** make `static.mjs` and the data-flow layer carry the variables each step's rule `set`s along the route. Have them evaluate the next rule's `when` against those values with `evaluateTable` from cases.mjs, and drop a combination that cannot hold. Until then, change SKILL.md step 5 to: "when a proof or the smoke route holds a step its rules exclude, write one path per end it leaves unshown".
3. **skill, medium**: hierarchy. `reference/chart.md:9` ("Do not group by topic or phase alone … group by shared data") gives an 18-leaf flat root. Agents then get only the root's context in "Where this state sits", and each leaf re-declares its inputs by hand. `reference/shapes.md:3` asks for "one composite per mode", and the session did not do that either. **Fix:** in chart.md, say that a root with more than about 8 leaves groups each phase of the source into a composite with one purpose. Each such composite has a description, an outcome its leaves produce, its declared `outputs` and its shared inputs. Here that is Evaluate and Apply outcome. Keep "group by shared data" for cells only, and give an example of the resulting prompt context.
4. **skill, medium**: `reference/chart.md` and `tables.md` say every state declares its writes, a rule's `set` included. On an agent state, `validate --strict` refuses exactly that. FRICTION 4: "on an agent state `validate --strict` refuses exactly that (A2: 'keep the trigger's variable undeclared')". **Fix:** in chart.md:9 and tables.md, say that a variable a rule `set`s on an agent state stays undeclared there (A2), and that the root's cell carries it.
5. **engine, low**: a leaf's file input with `"required": false` is not counted as a read in the scope analysis, so `comment.md` (written by Draft, read by Apply) gets D2 when the root declares it. Quote: FRICTION 5. **Fix:** count an optional file input as a read in the D2 analysis, as is done for variables.
6. **skill, low**: SKILL.md step 2 says "only missing prompts or stand-ins (A3)", but each missing prompt also gives E1 on `rounds` (FRICTION 6). The cases generator has no values for map parameters or bare booleans (`NO CASE`), and putting an agent's outputs under `vars` in a hand case is undocumented (FRICTION 7). After an unfinished real run, `<path>.trace.json` is still the dry run's (FRICTION 10). **Fix:** in SKILL.md step 2, name E1-on-rounds as expected. In `reference/testing.md`, document the case shape for agent leaves, and have cases.mjs draw values from a map parameter's `examples`. In check.sh, delete or rename the stale trace when a path does not end.
7. **scenario, low**: `expectations.md` names a "needs-info loop" (the reporter's answers) and "needs-info (waiting/closed)" as an end. The source finds replies through a new invocation, so one run cannot hold the loop. **Fix:** say whether an end `needsInfo` plus a listing that surfaces replied items (as here) satisfies it.
8. **session (for the record)**: `Finish`'s `rejected` has `when: true` (process.fsm.json:985). `Direct` skips verification for rejected and needs-triage directions (C3).
