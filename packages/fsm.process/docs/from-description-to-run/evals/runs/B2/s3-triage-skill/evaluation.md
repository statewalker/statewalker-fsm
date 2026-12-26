# Evaluation: B2 / s3-triage-skill (alternative B, hybrid)

Evaluator: a fresh context. I reran everything on copies under `/tmp/claude-0/s/447329204693/scratchpad/eval/B2/s3-triage-skill/` (`a`, `b`: scripted; `c`, `d`: real agent), using a frozen copy of the skill's scripts (`…/scripts`) and `FSM_CLI=/tmp/claude-0/s/447329204693/scratchpad/wt/packages/fsm.process/scripts/cli.mjs`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes` → `valid: Triage`, exit 0. `validate --strict` → `valid: Triage`. `cli build processes --home <tmp>` → `Triage d7c213e8…`, exit 0. |
| C2 | 3 | `CHECK_LAYERS=0 check.sh a`: 36/36 PASS (25 trial paths, 11 generated). Every end in the expectations has a passing path: readyForAgent (`triage-grilled`, `move-with-brief`, `move-without-brief`…), readyForHuman (`attention-pick`), wontfix as `alreadyImplemented` (`already-implemented`) and `rejected` (`bug-rejected`, `enhancement-rejected`), needsInfo (`note-kept`, `unusual-reconsidered`), plus needsTriage, listed, cancelled, unmatched, unconfigured, checkFailed. The needs-info → needs-triage return (reporter replied) is taken in `attention-pick` (picks #44, `CheckStanding:toMark`); the grilling loop in `triage-grilled` (`visits.Grill: 2`) and `grilled-again`. The default `check.sh a` (layers on) stops before the paths: `LAYERS FAILED` (see C6). |
| C3 | 3 | Every part of the source is in `MAPPING.md` and the chart: the setup check (MAPPING.md:9), interpretation of the request (:10), the three buckets, `[PR]/[issue]` tags and external filter (:11-13, :44), conflict flag-and-ask (:15-16), gather context with redundancy and prior rejection (:18, :48), recommend / wait for direction (:19-20), verify with verdicts (:21, :50), grill a round at a time (:23-24, :90), unusual transitions (:25-26), each outcome's comment and the wontfix *why* split (:30-32, :53), quick override with "ask whether they want a brief" (:29, :74-76), the needs-info template (:65), resuming from prior notes (:56), the disclaimer (:42). Assumed ends `unmatched` and `cancelled` are declared as assumptions (:84, :94); `CompleteOutcome` is justified by "exactly one category role" (:28). The skill's front matter is out of scope with a reason (:59). No omission, no invention. |
| C4 | 2 | People are 9 `asks` forms; every decision is an events table; agent work is 12 prompts with scripted stand-ins and the right tools (`Write` on each state with file outputs: ReadItem, GatherContext, Recommend, Verify, Grill, WriteBrief/Notes/Closing). The tracker is reached through `gh` (a fake `fixtures/bin/gh` with a call log) and comments are `comment.md` files with the disclaimer, posted by `Apply`. No per-item work (one item a run, RESULT.md:38) and no wait (needs-info is an end, MAPPING.md:98): both stated and fair. **Hierarchy is the gap**: the root holds 27 leaves and one composite (`Listing`, which has a description, an outcome and declared `outputs` `list.md`/`item` that its leaves write). The triage of one item (ReadItem…Apply), the grilling loop (Grill/AnswerRound) and the outcome application (PlanComment…Apply) are not phases; a `Grilling` composite was built and dropped on D5 (LOG.md:7). Context reaches agents from the root's description and inputs (quoted below), not hand-written text. Tiers fit (list below). |
| C5 | 3 | Descriptions are imperatives ("Compare the state roles the item carries with the state machine before anything else is done."), outcomes checkable ("comment.md starts with the AI disclaimer and follows the needs-info template…"), event descriptions name one fact ("The check found conflicting state roles."). The root's outcome is traced to the leaves that produce each clause (MAPPING.md:126-134); `Listing`'s outcome to `ComposeList` and `Pick`. |
| C6 | 2 | No trigger code: every decision is a CEL table; only `lib/standins.ts` and `scripted/index.ts` (stand-ins). Agent loops are bounded by `rounds: {max: 3, onExhausted: checkFailed}` (no counters). Person loops are unbounded by design (a decline ends them). But the cases layer finds 7 rule-set failures that make the default `check.sh` refuse to run any path: `RULE SET FAILS Triage/CheckStanding: toTriage … vars.startRoles[0] … index out of bounds`, `Triage/DecideOutcome: grill … No such key: recommendedState`, `Triage/AnswerRound: answered … no such overload: dyn<string> + dyn<list<map…>>`, `Triage/ReadItem: itemRead … No such key: category` → `LAYERS FAILED: … the paths did not run`. Each is unreachable on real routes (RESULT.md:18 explains), but the rules are unguarded (no `has()`/size check), and the session ran its paths with `CHECK_LAYERS=0` (LOG.md:10) instead of fixing them. |
| C7 | 3 | Copies `a` and `b` give identical summaries (`diff check-a.txt check-b.txt` → no difference). For each of the 36 homes the instance count (1), the hash of all `instances/*/data/*` files and the fake tracker's `items.json` hash are identical between `a` and `b` (`diff repro-a.txt repro-b.txt` → IDENTICAL). |
| C8 | 2 | LOG.md: 2 validate runs by hand (≤ 3); 11 `--static` runs, 7 trial-path runs and 5 generator runs, one stopped after 3 minutes with every generated path refused (LOG.md:9, a dead end); one start refused by a nested `required` (LOG.md:13). metrics.json: `designTurns: 2`, `reworkCalls: 2` (1 send-back from the reviewer, RESULT.md "Rounds: 1 send-back"), wall 1792 s, $11.70. |
| C9 | pass (with a failed loop path) | See below. |

Total C1–C8: **21 / 24**.

## C9: real agent

1. **`triage-grilled` (the agent loop; RESULT.md:70 names it as the next step, no `paths/real-*.json` was written)**: `CHECK_LAYERS=0 check.sh c claude triage-grilled` → `NOT ENDED triage-grilled (expected readyForAgent; it waits on a form: form answerRound … is open and the path has no answer left for it)`. History: CheckSetup → Interpret `triageOne` → ReadItem → CheckStanding `toMark` → MarkRole `marked` → GatherContext → Recommend → Direct `verify` → Verify `verified` → DecideOutcome `grill` → Grill `asked` → AnswerRound `answered` → Grill (visit 2) `asked` → AnswerRound (open). The agents did their work right: MarkRole set `status: triage` on #42 in the fake tracker; Verify reproduced the bug ("**Confirmed.** … Code path: `src/parse.js:4` splits each line with `l.split(",")`"); Grill, given the scripted answer `"Reading only.\nseparator"`, wrote in grilling.md "It does not say which choice to take on any of the four questions asked, so those stay open" and asked again. The cause is the path, not the process: its maintainer answer is a stand-in token, and it has no `stopped` answer to end the loop whatever the agent asks.
2. **`move-with-brief`** (supplementary): `check.sh d claude move-with-brief` → `PASS move-with-brief (readyForAgent)`, real agents Interpret, ReadItem, WriteBrief, Apply. The fake tracker's record: #42 labels `['status: agent', 'bug']`, one comment starting `> *This was generated by AI during triage.*` then `## Agent Brief`; the `gh` log shows `issue comment … body-file comment.md`, `issue edit … add-label status: agent,bug`, then a read-back.

## C4 detail

Agent states, tier/effort (own, else inherited from the root `normal`/`medium`):

| state | tier | effort | fit |
| --- | --- | --- | --- |
| Interpret | small | low | yes: routes a request by clear rules |
| ListItems | small | medium | yes: tracker queries by a config |
| ReadItem | small | low | yes: reads an item into item.md |
| MarkRole | small | low | yes: one label change and read-back |
| GatherContext | normal (root) | high | yes: codebase exploration, redundancy search |
| Recommend | normal (root) | medium (root) | yes: judging against rules |
| Verify | normal (root) | high | yes: reproduce a bug / run a PR's tests |
| Grill | big | high | acceptable: domain modelling and glossary/ADR edits; `normal`/`high` would also fit |
| WriteBrief | normal (root) | medium (root) | yes |
| WriteNotes | normal (root) | medium (root) | yes |
| WriteClosing | normal (root) | medium (root) | yes |
| Apply | small | medium | yes: mechanical posting by a fixed order |

No vendor `agent.model`; none without tier or effort.

"Where this state sits" from the run's `agent.WriteBrief.1.json` (`a/.home/triage-grilled/runs/*/instances/root/jobs/`):

> - Process Triage — Move an issue or external PR of the project issue tracker through the triage roles: interpret the maintainer's request, then list items, triage one, or move one directly. Expected outcome: The maintainer's request is carried out: the items asked for are listed, or the item carries exactly one category role and one state role with the comment its outcome requires posted and a wontfix closed; when it could not be, notice says why.
>   - variable `repo` = "acme/csvkit" — The tracker's repository, owner/name: name it in every tracker command.
>   - variable `codebase` = ".../world/csvkit" — Path of the local checkout of the project.
>   - variable `trackerConfig` = ".../world/docs/issue-tracker.md" — …
>   - variable `labels` = {"bug":"bug", …, "ready-for-agent":"status: agent", …} — The tracker's label string for each canonical role.

One level only: with a flat chart the brief-writer sees the whole process's purpose but no phase ("apply the triage outcome") between it and the leaf.

## The path checks themselves

- check.sh prints `AMBIGUOUS gen-listed-1: its checks also pass on gen-listed-2` and `AMBIGUOUS note-follows-state: its checks also pass on grilled-again, triage-grilled`.
- The 11 generated paths check only a route; all carry `"request": "Let's look at #48"` even where they end `listed` (`gen-listed-*`) or go through `Interpret:move`, because the generator reuses one hand path's params and gates stand-in rows to the path: the params do not describe the case.
- The trial paths pin what makes them distinct: `forms` on the shown text (`"pick#1": "## unlabeled (2)"`, `"decideOutcome#1": "ask first"`), `files` with negative checks (`"comment.md": "!What we still need"` in `progress-posted`), `vars.rolesAfter` in `attention-pick`, `visits` on the loops.
- The paths-needed layer reports 4 crossings no path checks (`briefChoice`, `postProgress`, `resembles`, `context.md`); with layers on, the 8 `Finish:*`/`PlanComment:toBrief`/`PlanApply:toConfirm` BRANCH lines appear only because the layers ran before any trace existed.

## Expectations

| expectation | met |
| --- | --- |
| roles as ends/decisions, not a copy of the label list as states | yes: ends `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `alreadyImplemented`, `rejected`; labels are a parameter (`labels`) and constants |
| agent work: categorise, verify, write a brief; people: maintainer decisions, reporter's answers | yes: Recommend, Verify, WriteBrief; 9 maintainer forms; the reporter's reply closes the needs-info loop by a later run (MAPPING.md:98), taken in `attention-pick` |
| outside systems as `ctx.job` or agent outputs, gap recorded | yes: comment.md with the disclaimer, checked by rule; the tracker through `gh` against a fake; RESULT.md:52-61 records fakes and "pass the real ones" |
| the PR branch as a parameter, branch or out of scope | yes: `kind` (issue/pr) with the deltas in the prompts (MAPPING.md:43); external filter in ListItems |
| ends: ready-for-agent, ready-for-human, wontfix, needs-info | yes, all with passing paths |

Expert answers: none (`questionRounds: 0`, no `r<n>-form.md`); nothing to honour.

## Findings

1. **skill, high** — the hybrid's and the session's paths bypassed the cases layer, which fails the default check. `check.sh <work>` stops with `LAYERS FAILED` on 7 `RULE SET FAILS` the `--static` check only warns about (RESULT.md:18 lists them as warnings). The session ran its paths with `CHECK_LAYERS=0` (LOG.md:10). Fix: in `.claude/skills/fsm-process-from-description/scripts/cases.mjs`, give the same severity as `static.mjs` (or have `static.mjs` report SET FAILS as errors) and seed cases with the variables every route into the state has set (dataflow's facts), so unreachable combinations stop failing; in `reference/tables.md`, show the guard (`has(vars.x) &&`, `size(l) > 0 ? l[0] : ""`) for a `set` that indexes a list or reads an optional output.
2. **skill, high** — the path generator does not reach the six domain ends. `FRICTION: check.sh --static --paths drops the required start parameters from the paths it writes, so the engine refuses all of them; it does not read fixtures/smoke-params.json.` and `FRICTION: the generator tries one shortest route to an end … it takes the first and gives up on six ends.` Result: `ends 3/10, decision branches 18/54`, and generated paths whose params contradict their route. Fix: in `scripts/static.mjs` (paths generation), take start params from `fixtures/smoke-params.json` (or `processes/cases.json` `_params`) and, when the witness data refuses a route, try the next route through another event into the same state (here `Interpret:move` instead of `triageOne`) before giving up.
3. **skill, medium** — chart.md's grouping rule pushes charts flat. `reference/chart.md:9` says "Do not group by topic or phase alone … (D5): ungroup it", and the session dropped its `Grilling` composite on D5 (LOG.md:7), leaving 27 leaves at the root. The rubric (and the agents' context) wants phases with an outcome and outputs that flow up. Fix: in `reference/chart.md`, allow a phase composite whose `outputs` its leaves write and whose description adds context the leaves' prompts need (e.g. "Apply the outcome": PlanComment…Apply; "Grill": Grill/AnswerRound with `grilling.md` as output), and make D5 in the validator accept a group that declares the cells it produces.
4. **skill, medium** — the real-agent step was left as "Next step" (RESULT.md:70) and the path chosen for it cannot pass with a real agent: its grilling answer is a token (`"Reading only.\nseparator"`) and it has no `stopped` answer. Fix: in `reference/testing.md`, require one `paths/real-*.json` run through the agent loop, with person answers that end a loop by a decline or a "stop" event whatever the agent asks (here AnswerRound `stopped`), and route/visit checks that allow extra rounds.
5. **skill, low** — `FRICTION: testing.md shows no hand case for an agent state in cases.json: the agent's outputs go among vars, an outputs key is ignored without a word.` and `FRICTION: tables.md's example lists only the agent's own outputs; that a variable a rule sets must stay undeclared on an agent state (A2) but be declared on a form state is only in agents.md.` Fix: add an agent-state case to `reference/testing.md` and the A2 rule to `reference/tables.md`; make `cases.mjs` warn on an unknown `outputs` key in `cases.json`.
6. **engine, medium** — `FRICTION: on the first visit of a form state entered with a reason, the form does not show it (the engine appends only a revisit's)` (found by a failing trial path, LOG.md:10). Fix: show `state.reason` on a first visit too, or document it in the forms docs.
7. **engine, low** — `FRICTION: an object parameter with nested required … the engine then refuses a partial value at start, before the chart's own "unconfigured" decision.` Fix: let the static check fill object parameters without nested `required`, or document that a decision on a parameter needs it free.
8. **scenario, low** — the source's needs-info loop crosses invocations ("returns to needs-triage once the reporter replies"); the expectation "needs-info (waiting/closed)" admits either an end or a wait. State which is wanted.

## Top changes to the hybrid

1. `packages/fsm.process/docs/from-description-to-run/alternatives/B-hybrid/bin/players.mjs:65` runs the trial paths with `CHECK_LAYERS: "0"`, so the Check stage reported `Hard refusals: none` while the default `check.sh` refuses the folder (`LAYERS FAILED`). Run the layers (`check.sh --routes --cases <work>`, or the trial paths with layers on) and make their ROUTE/RULE lines hard refusals that send the work back.
2. `alternatives/B-hybrid/processes/Hybrid/prompts/Design.md`: require a `paths/real-*.json` through the agent loop run once with `claude` before ending the turn (the session wrote it as "Next step"), with answers that end person loops by a decline; and in `prompts/Verify.md` have the reviewer check that it exists and passed.
3. `alternatives/B-hybrid/processes/Hybrid/prompts/Verify.md`: add the hierarchy and path-check items of the rubric (phase composites with outputs flowing up; AMBIGUOUS lines; generated paths whose params contradict their route), so the reviewer sends back a flat 27-leaf root and vacuous checks instead of passing on one finding.
