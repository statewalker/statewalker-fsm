# Evaluation: F2i2r / s3-triage-skill

The session followed skill F2, the fractal skill. The evaluator reran everything on copies under `/tmp/claude-0/s/243640987280/scratchpad/eval/F2i2r/eval/s3-triage-skill/`, using a frozen copy of the scripts (`scripts/`):

- `a`: `check.sh a`, then `check.sh a claude real-evaluate`;
- `b`: `check.sh b`;
- `c`: `check.sh --static --paths c`;
- `contract.mjs diff b`.

Outputs are in `check-a.txt`, `check-b.txt`, `static-paths-c.txt` and `claude-a.txt` in that folder.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes` gives `valid: IssueTriage` with no warning. `cli build processes --home …/buildhome` gives `IssueTriage e120e99b…`. `check.sh` gives `validate: ok; build: ok`. `--static` gives `static: ok, 39 warning(s)`, all `DATA READ BEFORE WRITE`. Those are static-check advisories, and RESULT.md explains them as one class. |
| C2 | 3 | `check.sh a` and `check.sh b` give 24 of 24 PASS, with no LAYERS FAILED. See the table below for which ends a path runs and which only the static layers prove. |
| C3 | 3 | Every stage of the source is in MAPPING.md and in the chart. The disclaimer is the constant `disclaimer`, checked in `Brief`, `Notes` and `Closing`. The role conflict is `Sort`/`AskRole`. A missing label map is `Setup`, which ends `unconfigured`. The unusual-transition flag is `Judge`/`Confirm`. The quick override and its brief offer are `Confirm`/`OfferBrief`. The three wontfix reasons are `Closing`'s rules, and only a rejected enhancement reaches `KeepRejection`. The needs-triage optional comment is `Choose`, which goes to `Notes` only when something is established. The ends `unmatched`, `notFound` and `cancelled` are assumed, and RESULT.md says so. `disable-model-invocation` is declared out of scope, with the reason. Nothing is invented. |
| C4 | 2 | The primitives are right. Every maintainer act is an `asks` form (`Pick`, `AskRole`, `Decide`, `Answer`, `Confirm`, `OfferBrief`). Data decisions are rules (`Setup`, `Sort`, `Judge`, `Choose`, `Landed`). Agent work has prompts, stand-ins and `Write`. The tracker is a fake `gh` (`fixtures/bin/gh`). **The hierarchy is flat**, which costs the point; see the hierarchy notes below. |
| C5 | 3 | Every `description` is an imperative, for example `Grill`: "Work the maintainer's last answers into the record, then ask the next round of questions…". Outcomes are facts a rule tests, for example `Brief`: "comment.md starts with the disclaimer…", which its rule checks with `startsWith(constants.disclaimer)` and `hasHeading`. Each event description names one fact. The root's outcome ("the list is shown, or the item carries one category role and one state role, with the comment its state asks for") is produced by `List`/`Pick`, then `Post` and `Landed`, as listed in MAPPING.md's Goals. |
| C6 | 3 | There is no trigger or handler code. Every rule is CEL in the tables, so no stray import is possible. Agent revise loops are bounded (`rounds.max: 3`, `onExhausted: checkFailed`; `Post` has 2). The loops with no bound all go through a person (`reask`, `Grill`↔`Answer`, `Confirm:reconsider`). `Post`'s prompt is idempotent: "When you are sent back, the actions are already done: read the item again and correct the record only. Never post, label or close a second time." |
| C7 | 3 | `a` and `b` give the same PASS, FAIL and AMBIGUOUS lines (diff empty). Each path's home has the same number of instances (1 each) and the same sha1 of every `instances/*/data/*` file (`sig-a.txt` against `sig-b.txt`, diff empty). The generator on `c` wrote `gen-*.json` byte-identical to the session's. |
| C8 | 2 | From LOG.md and `logs/metrics.json`: 0 direct `validate` runs, 25 `check.sh` runs (metrics: 27), 27 min wall time (1641 s), $9.45, 1 restart (the missing `param:*` reads), 0 sub-agents. Dead ends: one generator run was stopped and started again; `LAYERS FAILED` came 3 times (`logs/13`, `logs/22`, `logs/26`), each after the static check had said `ok`; the first real run failed (FRICTION 11). |
| C9 | pass | `check.sh a claude real-evaluate` gives `PASS real-evaluate (readyForAgent)`. Nine agent jobs ran on claude. Details below. |

**Total: 22 / 24.**

## C2: which ends a path runs, and which only the static layers prove

| expected end or loop | hand path, run (PASS) | static layers / generator |
| --- | --- | --- |
| ready-for-agent, with a brief | `evaluate-grill` (verify, then a 3-round grill), `real-evaluate`, `move-no-brief` (no brief: `!comment.md`) | witnessed; not generated |
| ready-for-human | `move-human` (`### Why this needs a human`, "not verified") | witnessed; not generated |
| wontfix | `reject-enhancement` (`.out-of-scope/dark-theme.md`), `unusual-reconsider` (already implemented, `!.out-of-scope`) | witnessed; not generated |
| needs-info | `conflict-notes` (`## Triage Notes`, `@cy`) | witnessed; not generated |
| needs-triage | `attention-pick` (no comment) | witnessed; not generated |
| shown, unmatched, notFound, cancelled, unconfigured | `agents-list`, `unmatched`, `not-found`, `no-direction`, `unconfigured` | the generator made 10 paths for 4 of these ends (`unmatched`, `shown`, `notFound`, `cancelled`), all PASS |
| failed, checkFailed | `tracker-down`, `read-bound` | witnessed |
| grill loop, verify loop, `Confirm:reconsider` loop, `Pick:reask`, `Confirm:reask`, `Decide:reask` | `evaluate-grill` (`visits` Decide 4, Answer 3), `unusual-reconsider`, `attention-pick` (`visits` Pick 3), `move-human` (`visits` Confirm 3) | not generated |
| needs-info, then the reporter replies, then needs-triage | out of run by design (MAPPING.md: "the reply starts another run, whose list shows the item") | – |

Some cases are proved only by the static layers and rule cases, and no path runs them:

- `AskRole:reask`, `OfferBrief:reask`, `Answer:reask`;
- a wontfix for a rejected bug;
- `reporterReplied == true`;
- every pull-request case. The fake tracker holds no PR, and RESULT.md says "Not run by a real agent: … any pull request".

`check.sh` reports "35 of 90 pair(s) no path's trace takes, each on a covering route".

The generator (`check.sh --static --paths`, on copy `c`, 340 s) makes 10 paths, and all 10 pass. It reports "ends 4/10, decision branches 16/43" and 46 not generated. Most of the misses come from "IssueTriage/Sort: the simulated data takes evaluate, not move (the route's earlier inputs decide it)" and "IssueTriage/Decide: no answer its form schema allows takes grill".

## C4: hierarchy and agent tiers

**Hierarchy.** The root's 23 states are all direct children. `Browse`, `Assess`, `Grilling`, `Confirmation` and `Apply` are real phases, each with one purpose, but they exist only as rows of `contracts.json` `"groups"` (RESULT.md: "D5 turned all five into groups in the root … so the chart itself is flat"). So no composite carries a phase `description`, `outcome` or `outputs` for its leaves. Every agent sees only the root as its context. The root's `outputs` (`comment.md`, `GLOSSARY.md`, `docs/adr/*.md`, `.out-of-scope/*.md`, `message`) are written by its leaves, so outputs do flow up one level.

The "Where this state sits" section of `agent.Grill.1.json` (`a/.home/evaluate-grill/runs/057e…/instances/root/jobs/`, `outcome.call.prompt`) reads in full:

> ## Where this state sits
>
> - Process IssueTriage — Move issues and external pull requests through the triage roles with the maintainer. Expected outcome: The request is answered: the list is shown, or the item carries one category role and one state role, with the comment its state asks for.

A `Grilling` composite would have told the agent the phase's purpose: "grill it into shape … until GLOSSARY/ADRs hold the decisions". The leaf's own prompt carries that text instead, written by hand.

**Agent states**, with their tier and effort (own, or inherited from the root, which has `normal`/`medium` at `process.fsm.json:10-11`):

| state | tier | effort | fit |
| --- | --- | --- | --- |
| `Interpret` | small | low | own (`process.fsm.json:636`); fits classifying a request |
| `List` | small | medium | own (`:749`); fits a tracker query and sort |
| `ReadItem` | small | medium | own (`:928`); fits extraction |
| `Explore` | normal | medium | inherited; fits a codebase search and judgement |
| `Recommend` | normal | medium | inherited; fits judging against rules |
| `Verify` | normal | medium | inherited; acceptable (reproducing a bug, running tests) |
| `Grill` | big | high | own (`:1624`); fits domain modelling, glossary and ADR writing |
| `Brief` | normal | medium | inherited; fits writing |
| `Notes` | normal | medium | inherited; fits writing to a template |
| `Closing` | normal | medium | inherited; fits writing |
| `Post` | small | medium | own (`:2401`); fits a mechanical tracker update |

No agent state lacks a tier, and none names a vendor's `agent.model`. There is no fault.

No children are spawned. The source has no per-item or simultaneous work: the list is shown and one item is picked, so none is needed.

**Path checks.** The hand paths pin what makes each one distinct:

- `route` steps, with negations (`!Decide`, `!KeepRejection`, `!OfferBrief`, `!Confirm`);
- `visits`;
- `forms` texts ("This transition is unusual: an unlabeled item", "Grilling comes after the claim is verified");
- `files` (`!comment.md`, `.out-of-scope/dark-theme.md`);
- `vars.message`.

`AMBIGUOUS` comes only between generated paths: gen-cancelled-2 against gen-cancelled-3, and gen-shown-1 against gen-shown-2. The skill calls these advisory. The generated paths are weak:

- their `params.request` contradicts their route. `gen-cancelled-1` asks "What's ready for agents to pick up?" and takes `Interpret:itemNamed`, because its stand-in ignores the request.
- They have no `forms`, `vars` or `files` checks.

`NEEDED` lists 7 variables that no path checks where they are used (`found`, `categoryRoles`, `reporterReplied`, `implementedAt`, `writeBrief`, `kbTopic`, `kbEntry`).

## Expectations

- **Roles as ends or decisions, not a label copy.** Met. The five state roles are the ends of `Landed`. The work states are acts (`Explore`, `Decide`, `Grill` and so on), not labels.
- **Agents categorise, verify and brief; people decide and answer.** Met: `Recommend`, `Verify`, `Brief`/`Notes`/`Closing`, and the maintainer's forms. The reporter's answer is out of run: `needsInfo` is an end, and a reply re-enters through `List`'s third bucket. This is a reasonable reading and it is stated.
- **Outside systems.** Met, and more. The tracker is reached through a fake `gh` with a log (`fixtures/.server/`). The disclaimer is checked in `comment.md`. RESULT.md records the gaps: the real AGENT-BRIEF.md and OUT-OF-SCOPE.md were replaced by fakes, the two skills are absent, and GLOSSARY.md and the ADRs stay in the run folder.
- **PR branch.** Partly met. The parameter `prsInScope` and the PR deltas are in the prompts of `ReadItem`, `Verify`, `Recommend` and `Brief`. No fixture PR exists, so no path runs the PR branch, and RESULT.md says so.
- **Ends.** Met: ready-for-agent with a brief, ready-for-human, wontfix (two reasons) and needs-info, plus needs-triage.

F2 specifics:

- `contract.mjs diff b` gives `STUBS none` and `contracts: unchanged`.
- The `gen-*.json` files were generated, not hand-written: the generator rewrote them byte-identical.
- `real-evaluate.json` is the real-agent path.

## C9: the real agent

`check.sh a claude real-evaluate` gives `PASS real-evaluate (readyForAgent)`. Nine jobs ran on claude: Interpret, ReadItem, Explore, Recommend, Verify, Grill ×2, Brief, Post. "not run by a real agent here: Closing List Notes".

What the agents wrote, against the outcomes:

- **`verification.md`.** It ran `npm test` and a node script: "`endOf` returned 1440 … `openFor` returned 10, not 20 … **Confirmed.** The code path is `src/schedule.js`, function `endOf`". This matches `Verify`'s outcome.
- **`GLOSSARY.md` and `docs/adr/0002-end-past-midnight.md`.** Grill wrote both, recording "overnight watering" and the decision on ends past midnight.
- **`comment.md`.** It starts with `> *This was generated by AI during triage.*`, then `## Agent Brief` with summary, current, desired, acceptance criteria and out of scope. It cites ADR 0001 and says the GLOSSARY and ADR 0002 changes "were not in the codebase when this brief was drafted".
- **The fake tracker's log.** One `comment` on #42 with the disclaimer, one `edit` adding `bug` and `agent-ready`, and no `close`, which matches the path's `files` checks.

The weakness the session reported is reproduced: the run's GLOSSARY and ADR are not copied into `codebase`.

## Sub-agents

None were used (`metrics.json` `subAgents: 0`; LOG.md FRICTION 2: "So no sub-agent either: a sub-agent edits one `parts/<Key>.json`, which a group does not fit"). There was no rework to judge.

## Findings

1. **skill, high.** D5 flattened every phase, so the chart has no hierarchy and agents get no phase context.
   - F2's `SKILL.md` step 3 and the base `reference/chart.md` ("Group by shared data … D5: ungroup it") send every part of several acts into the root when `validate` reports D5. Here that was all five parts (`Browse`, `Assess`, `Grilling`, `Confirmation`, `Apply`), even `Grilling`, whose two states share `questions` and `answers`.
   - Every agent's "Where this state sits" then shows only the root, and the phase purpose has to be written by hand in each prompt.
   - FRICTION 2: "A part that D5 turns into a group cannot be spliced, and D5 did that to all five parts of several acts. Instead: root rewritten with placeholder states."
   - **Fix:** in F2 `SKILL.md` step 3, keep the part as a composite whenever its states share at least one cell or form a loop, and let D5 only demand that inputs read from outside be declared on the composite. Alternatively, in `src/definitions/scopes.ts` D5, count only the cells written up, not the read-only inputs and parameters, so an agent loop over the shared record is not flagged. Teach `contract.mjs extract/splice` to splice a part into a composite with several states.
2. **engine, high.** `submit_outputs` takes a malformed call over a correct result.
   - `src/node/cli-agent/adapter.ts:263` reads `const outputs = submitted ?? final.outputs ?? {}`. A `submit_outputs` call that wraps every variable in one `outputs` text is kept, and the correct structured result after it is dropped. The tool did not refuse the shape, and with every output optional the state failed.
   - FRICTION 11: "the adapter keeps that call and drops the correct structured result after it … the tool does not refuse the wrong shape."
   - **Fix:** validate `submit_outputs` arguments against the declared outputs and return an error naming the expected keys. Or prefer `final.outputs` when `submitted` holds no declared key. The prompt workaround the session added ("Give each variable to `submit_outputs` as an argument of its own") should not be needed.
3. **skill and engine, medium.** The path generator is slow, silent and reaches few ends.
   - `check.sh --static --paths` took 340 s here (414 s in the session) with no progress output. It reached 4 of 10 non-engine ends and 16 of 43 branches.
   - It cannot carry `Interpret`'s `mode` to `Sort`, and finds no form answer that takes `Decide:grill`, because the rule needs an earlier `verdict`.
   - FRICTION 3: "took 414 s on 23 states without a line of progress, and reached 4 of the 12 ends".
   - **Fix:** in `scripts/static.mjs` (the paths stage), print a line per end tried and accept a time budget. Seed the search with the hand paths' `params` and answers, and with `cases.json`, so early variables carry forward. In F2 `SKILL.md` step 4, say to write the hand paths to every root end first, and run the generator last, in the background.
4. **skill, medium.** `contract.mjs` misses parameters read in form texts or rules.
   - `contract.mjs` counts `param:x` as a read only when a state declares it as an input, not when a form text or rule reads `params.x`. Meanwhile `reference/stub.md` says a parameter "needs no declaration". This caused the session's only restart.
   - FRICTION 1: "every part whose agent later declares its parameters shows as `CHANGED`. That was the whole cause of the one restart."
   - **Fix:** either make `contract.mjs` collect `params.*` from CEL and form texts, or change `stub.md` to say stubs declare the parameters they read as inputs.
5. **engine, low.** A dataflow warning ignores the exit's own guard.
   - `READ BEFORE WRITE` fires for optional outputs of a multi-exit agent state even when the exit's `when` requires them (`has(outputs.item)`). That gives 39 warnings of noise, and `LAYERS FAILED` appeared three times after `static: ok`.
   - FRICTION 5 and FRICTION 6.
   - **Fix:** in `scripts/dataflow.mjs`, treat an output that the taken exit's rule tests with `has()` as written on that route. Make the static check try the same witness data as the layers, so `NO CASE` shows up there first.
6. **engine, low.** Branch coverage reads stale traces.
   - On a fresh copy, `check.sh` reports `branches: 17 decision branches, 9 taken by a path` and 8 `BRANCH … no path takes this decision branch` lines, including `Landed:wontfix`, before running paths that take them. The session's `logs/31` says 17 of 17.
   - The layers before paths read `logs/check`'s old traces.
   - **Fix:** in `scripts/check.sh` and `layers.mjs`, compute branch coverage in the `--replay-only` pass after the paths, not before.
7. **scenario, low.** The needs-info loop is ambiguous. `expectations.md` lists "the reporter's answers (needs-info loop)" as people's work, but also accepts "needs-info (waiting/closed)" as an end. **Fix:** say whether the reporter's reply must be a form within one run or may start a new run.
