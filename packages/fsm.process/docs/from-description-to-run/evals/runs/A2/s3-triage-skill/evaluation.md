# Evaluation: A2, s3-triage-skill

Evaluator: a fresh context. Every result below was rerun on copies with the frozen scripts (skill v21): `/tmp/claude-0/s/950942491383/scratchpad/eval/A2/eval/s3-triage-skill/scripts`, `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`. Copies: `…/eval/s3-triage-skill/a` and `…/b` (scripted, one after the other) and `…/c` (C9, real agent). `.home/` and `logs/check/` were removed from each copy before its run.

| Id | Score | Summary |
| --- | --- | --- |
| C1 | 3 | validate (plain and `--strict`) `valid: Triage`, no warnings; build ok |
| C2 | 3 | 23 of 23 paths PASS on both copies; every expected end and loop is run by a path |
| C3 | 3 | every stage, decision, person and the PR delta are in the chart; inventions are declared assumptions |
| C4 | 2 | right primitives and tiers; the root's outputs carry only `status`, so the comment and the applied roles do not flow up |
| C5 | 3 | imperative descriptions, checkable outcomes, one-fact events, Goals table in `MAPPING.md` |
| C6 | 3 | tables only, no handler code; every agent loop bounded by `rounds`; only the skill's stand-in player is imported |
| C7 | 3 | both copies: same 23 lines, same routes, same run and child counts, identical data files and fixture worlds |
| C8 | 3 | 1 direct validate, 6 `check.sh` runs, 22 minutes, no dead end |
| **Total** | **23 / 24** | |
| C9 | pass | `real-info` with `claude`: PASS `needsInfo`, 9 agent jobs (an agent loop: Grill twice) |

## C1 Valid and built: 3

- `node cli.mjs validate a/processes` → `valid: Triage`; `--strict` → `valid: Triage`, no `error`/`warning` lines.
- `node cli.mjs build a/processes --home …/buildhome` → `Triage e0d8fdf4…`.
- `check.sh a` first line: `validate: ok; build: ok`.

## C2 Every path runs: 3

`check.sh a` and `check.sh b` (`check-a.txt`, `check-b.txt` in the scratch folder): 23 PASS lines each, exit 0.

| expected (expectations.md) | path run | ends |
| --- | --- | --- |
| ready-for-agent with brief | `smoke` (evaluated, grilled, brief comment), `override` (role only, `!Compose`) | `readyForAgent` |
| ready-for-human | `human` (with the reconsider loop) | `readyForHuman` |
| wontfix (implemented) | `implemented` (`!Verify`) | `closedImplemented` |
| wontfix (rejected) | `rejected` (enhancement, `kept.md`), `unusual` (bug) | `closedRejected` |
| needs-info (waiting) | `info`, `conflict` | `needsInfo` |
| grilling loop | `smoke` (Grill asking → AnswerRound answered → Grill shaped), `info` (stopped) | |
| the maintainer's other loops | `human` (Direct:reconsiderAsked), `unusual` (ConfirmUnusual:changed → CheckMove), `listing` (Pick:reask), `conflict` (ResolveConflict:reask), `info` (Compose:revise) | |
| other ends | `override-back` `needsTriage`, `refused` `notApplied`, `listing` and `gen-listed-*` `listed`, `gen-*` `unmatched`/`unreachable`/`notFound`/`cancelled`/`checkFailed`, `walk-unconfigured` `unconfigured` | |

Run by a path vs only proved: every end is run by a path except `failed` (engine-sent, only in `proof.md`: `Interpret:failed engine`). The layers prove only 8 of 15 ends (`proof: Triage 8/15 ends`): the seven Change ends and `notApplied` are proved by no layer, only run by the session's hand-written paths (see finding 1). The shared generator produced 11 `gen-*` paths and `walk-unconfigured`; it reported `not generated` for 9 ends and 15 loops/branches (`Triage/RouteItem: the simulated data takes evaluating, not overriding`, `Triage/Gather: no schema-minimal output of its agent takes gathered`).

Not run by any path: a pull request through the evaluation (a `kind: pr` stand-in row for #46 exists in `standins.json:355` and a Gather row for `kind: pr`, but no path picks #46), the needs-info loop back from a reporter reply (modelled as a later run, owner answer `needs-info-end`). 29 of 82 pairs are in no trace, all `revise`/`failed`/`checkFailed` of agent states.

Path checks: each hand path pins what makes it distinct with a `route` (e.g. `override`: `"RouteItem:overriding","!Gather",…,"NeedComment:roleOnly","!Compose"`; `implemented`: `"!Verify"`), plus a `files` check on a phrase of the stand-in's comment. One `AMBIGUOUS` line: `gen-listed-1: its checks also pass on gen-listed-2, listing` (a generated path; vacuous beside the other two). `refused` and `conflict` check only the route (no `files`, no tracker log), and no scripted path can check the fake tracker's log, since the stand-ins do not call it; only the `real-*` paths check `fixtures/.server/log.jsonl`.

## C3 Fidelity: 3

`MAPPING.md` covers every sentence of the source, and the chart matches it:

- The setup check ("tell the user to run `/setup-matt-pocock-skills`") → `CheckSetup` → `unconfigured`.
- The invocation examples → `Interpret` (`attentionAsked`, `roleAsked`, `itemNamed`, `moveAsked`, `unmatched`).
- The three buckets, oldest first, counts, `[PR]`/`[issue]` tags, external-only discovery → `Survey` prompt and the `Pick` form message (counts per bucket computed in CEL, process.fsm.json:238).
- State-role conflicts are checked first → `ReadItem:conflicting` → `ResolveConflict`.
- Steps 1–5 → `Evaluate` (`Gather`, `Recommend`, `Direct`, `Verify`, `Grill`/`AnswerRound`) and `Change` (`Compose`, `Apply`). "Before any grilling, check the claim" → `Direct`'s `grillAsked` needs `has(vars.verdict)`, run in `smoke` (`Direct:reask`).
- The wontfix sub-cases (implemented: point to it, no `.out-of-scope/`; rejected bug; rejected enhancement kept in `.out-of-scope/`) → `Compose`'s rule (`keptFile` empty unless an enhancement is rejected).
- The quick override (confirm, skip grilling, ask about a brief) → `RouteItem:overriding` → `ConfirmOverride` with `writeBrief`. "Flag unusual transitions" → `CheckMove`/`ConfirmUnusual`.
- The disclaimer → `constants.disclaimer` and `startsWith` in `Compose` and `Apply`.
- The PR deltas → `kind`, used in `Gather` (heading Diff), `Verify`, `Recommend` (merge, next step on the diff), `Compose`.
- Resuming → `hasNotes`, `replied`, the dossier's section Updated picture.

Inventions are all recorded as assumptions in RESULT.md: the `reconsider` choice in `Direct`, the refusal ends `unmatched`/`unreachable`/`notFound`/`notApplied`, verifying an enhancement by confirming the behaviour is missing, and asking about a brief for `ready-for-human` too. `disable-model-invocation` is out of scope, with its reason. Nothing is dropped silently.

## C4 Right primitives: 2

- People: six `asks` (`Pick`, `ResolveConflict`, `Direct`, `AnswerRound`, `ConfirmUnusual`, `ConfirmOverride`), each declinable to an end.
- Data decisions are tables: `CheckSetup`, `RouteItem`, `CheckMove`, `NeedComment`, `Settle`.
- Agent work is nine prompts with stand-in rows (`scripted/standins.json`). `Write` is inherited from the root for `Gather`, `Recommend`, `Verify`, `Compose` (file outputs); `Grill` adds `Skill`; `Interpret` has only `read_data`.
- No spawned children and no timers. That is right: one item per run, and the reporter's reply is a later run (owner answer `needs-info-end`).
- The outside systems: the tracker is a fake `gh` (`fixtures/bin/gh`, log `fixtures/.server/log.jsonl`). The comment is an output file `comment.md` that starts with the disclaimer. The gap ("only GitHub's `gh` has been tried") is recorded in RESULT.md.

Hierarchy:

- `Browse`, `Evaluate` and `Change` are real phases, each with one purpose, a description and an outcome. `Browse` outputs `item`. `Evaluate` outputs `dossier.md`, `category`, `outcome` and `established`, all written by its leaves. `Change` outputs `category`, `outcome` and `note`.
- **Gap:** the results the root's outcome names do not flow up. `comment.md` and `kept.md` are `cells` of `Change`. `appliedRoles`, `commentUrl` and `closed` are outputs of `Apply` only. The root's `outputs` hold only `status` (process.fsm.json:22). So the run's declared result does not show that "it carries exactly one category role and one state role, with the comment its outcome calls for".
- Context comes from the ancestors. The C9 prompt for `Verify` (`c/.home/real-info/.../jobs/agent.Verify.1.json`) has this "Where this state sits" section:

  > Where this state sits
  >
  > - Process Triage — Triage the issues and external pull requests of a project with its maintainer: show what needs attention, evaluate one item, and leave it with one category role and one state role. Expected outcome: When an item was triaged, it carries exactly one category role and one state role, with the comment its outcome calls for; when only a listing was asked, the listing was shown.
  >   - variable `repo` = "…/world/repos/notes" — The absolute path of the project's checkout.
  >   - variable `tracker` = "acme/notes" — …
  >   - variable `trackerConfig` = "docs/agents/issue-tracker.md" — …
  >   - variable `labels` = {"bug":"type: bug",…} — The tracker's label for each canonical role.
  > - Inside Triage › Evaluate — Evaluate the item with the maintainer: context, recommendation, verification of the claim, grilling when it needs fleshing out. Expected outcome: dossier.md holds what was found and settled; …

  (quoted from the scripted `smoke` run's `agent.Verify.1.json`; the C9 run has the same structure). The prompts name variables; they do not repeat this context by hand.

Agent tiers and efforts. Each fits its work; none uses a vendor `agent.model`.

| state | tier | effort | source | fits? |
| --- | --- | --- | --- | --- |
| Interpret | small | low | own | yes (classification against fixed categories) |
| Survey | small | medium | own | yes (query, filter and sort by rules) |
| ReadItem | small | low | own | yes (extraction) |
| Gather | normal | medium | root | yes (exploring and searching by concept) |
| Recommend | normal | medium | root | yes (judging against rules) |
| Verify | big | medium | own tier, root effort | acceptable (reproducing and running tests across files); normal would also do |
| Grill | big | high | own | yes (domain modelling, glossary and ADRs) |
| Compose | normal | medium | root | yes (writing against templates) |
| Apply | small | medium | own | yes (mechanical tracker commands, checked) |

In C9 the tiers mapped to haiku, sonnet and opus models (28/26/37 progress frames).

## C5 Goals and events: 3

- Descriptions are imperatives: "Interpret what the maintainer asked for…", "Gather the context…", "Show the maintainer…", "Apply the outcome on the tracker…".
- Outcomes are checkable facts, e.g. Gather: "dossier.md holds the item, … implementedAt says where the behaviour already exists".
- Each event description names one fact: "The maintainer named the state role that holds.", "The decision found the move unusual."
- `MAPPING.md` § Goals ties each composite's outcome to its leaves.
- Small nit: `Settle`'s `closedRejected` is `when: "true"`, a catch-all. It is safe only because `outcome` is an enum.

## C6 Code: 3

- The process has no trigger or handler code; it is tables only (alternative A).
- `scripted/index.ts` imports only `../lib/standins.ts`. That file is identical to the skill's `scripts/standins.ts` (diff: none), and it imports only `../scripted/standins.json`.
- Every loop without a person is bounded: `rounds.max` 3 (2 for `Interpret`, `ReadItem` and `Apply`), with `onExhausted` `checkFailed` (`notApplied` for `Apply`).
- The loops with a person are Grill/AnswerRound, Direct, and ConfirmUnusual → CheckMove.

## C7 Reproducible: 3

- `diff` of the PASS lines from `check-a.txt` and `check-b.txt`: identical.
- The routes in `logs/check/*.trace.json`: identical.
- Per home: 1 run and 1 instance in every path on both copies. There are no children.
- Every `instances/root/data/*` blob hash (comment.md, dossier.md, kept.md) is identical across the copies, and the md5 of every file in each path's `world/` (the fake tracker and the checkout) is identical.
- Only timestamped log, job and snapshot files differ.

## C8 Effort: 3

From `LOG.md`:

- One direct validate (17:09:28, expected to report only the missing prompts plus D2/D5).
- Six `check.sh` runs. One scripted failure (`unusual`, a check on a file that route never writes), fixed in one step.
- No dead end, no give-up. Wall time 22 minutes (`logs/metrics.json`: `wallSec` 1323, cost $6.68, of which $1.23 is the real agent).

## C9 Real agent: pass

`check.sh c claude real-info` ran detached, and I polled its log (`…/eval/s3-triage-skill/c9.log`):

```
PASS       real-info (needsInfo)
  agent    agent.Apply.1.json: claude … agent.Grill.1.json, agent.Grill.2.json … agent.Verify.1.json: claude
  not run by a real agent here: Survey
```

Route: `Interpret -itemNamed-> ReadItem -read-> RouteItem -evaluating-> Gather -gathered-> Recommend -recommended-> Direct -verifyAsked-> Verify -verified-> Direct -grillAsked-> Grill -asking-> AnswerRound -answered-> Grill -shaped-> Direct -decided-> CheckMove -usual-> NeedComment -commentDue-> Compose -composed-> Apply -applied-> Settle -needsInfo`.

Checked against the outcomes:

- `Interpret` returned `said: ""`. This confirms the session's late prompt fix, which it had not rerun with the real agent.
- `dossier.md` has an Updated picture. It does not re-ask the version, and it notes the word as answered ("do not ask again").
- `Verify` ran `npm test` and probes in a copy, with verdict `insufficient`.
- Grill wrote `GLOSSARY.md` (+1 line) and `docs/adr/0002-search-matches-literal-text.md` in the checkout copy. 11 entries in `established`.
- The fake tracker's log has one `comment` on #45. It starts with the disclaimer and holds the template, every `established` entry and one specific question to `@sam`. The log has no `close`. `appliedRoles` is `["bug","needs-info"]`.
- One remark: two established entries (closing after 30 days, the definition of done) are the agent's own proposals. The scripted answer told it to "take the answer you propose".

## Expectations

- Triage roles as ends or decisions, not a copy of the label list as states: met. The ends are `needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `closedImplemented` and `closedRejected`. The categories are a variable.
- Agent work for categorising, verifying and briefs, and people for the maintainer's decisions: met. The reporter's answers are a later run, not an in-run wait. RESULT.md records this with the owner's answer.
- Outside systems as agent outputs and a fake, with the gap recorded: met (`comment.md` with the disclaimer, fake `gh`, the RESULT.md section "Outside resources").
- The PR branch as a parameter or branch: met as the variable `kind`, but no scripted or real path evaluates a PR.
- Ends: ready-for-agent with brief, ready-for-human, wontfix and needs-info are all run.

## Findings

1. **skill, high: the static proof and the path generator stop at the first data-infeasible route.** The proof takes the shortest covering route: `Interpret:itemNamed → … → RouteItem:overriding`. No run can take it, because `itemNamed` sets `mode` to `triage`. On that route the proof and the generator fail, and they try no other route (`moveAsked → overriding`, or `evaluating → Evaluate`). This produced 9 false `FLOW UNSET` lines, `proof: Triage 8/15`, and 9 ends plus 15 loops/branches `not generated`. The generator also cannot pass `Gather` ("no schema-minimal output of its agent takes gathered"), because the rule needs file headings. So the session broke the skill's rule "Write no path files by hand" (`reference/testing.md:3`) and wrote 11 paths by hand. LOG.md:14, "FRICTION: the covering routes and the data flow ignore that two decisions read one variable (`mode`…): every shortest route goes `itemNamed`, then `overriding`, which no run can take"; LOG.md:13, "The generated smoke went to `unreachable`, three steps in. Instead: took `smoke.json` over and wrote one path per end and loop, against 'Write no path files by hand'". **Fix** in `alternatives/A-skill/skill/scripts/static.mjs` and the shared generator:
   - carry the `set` values along a route, and drop a route whose decision `when` contradicts them;
   - once the shortest route breaks, try the next covering route to the same end;
   - for agent outputs, synthesise file contents that satisfy `hasHeading`/`containsLoose` predicates (or play the session's own stand-in rows) before reporting `not generated`.
   Until that is done, `testing.md` should say when hand paths are allowed.
2. **skill, medium: layer 2 and the data flow report cases the engine cannot reach.** `RULE SET FAILS` fires for `outputs.said`/`outputs.stateRoles` being absent, although they are required outputs that the engine refuses first. It also fires for `vars.outcome` being absent under `mode == "override"`, which `moveAsked` always sets. Layer 2 also judges stand-in rows without the variables the rule reads from earlier states (LOG.md:13, "layer 2 judges a stand-in row without the variables its rule reads from earlier states (`view`, `hasNotes`, `outcome`)"). The session spent its RESULT.md "Contested findings" section on 13 such lines. **Fix** in `scripts/cases.mjs`: never generate `absent` for a required agent output. Seed a stand-in row's case with the vars that the covering route sets. Treat a var that is set together with the event the rule tests as present.
3. **skill, medium: outputs do not flow up to the root, and the skill does not ask for them to.** The root outcome names the item's roles and comment. Yet the root's `outputs` hold only `status`, `comment.md`/`kept.md` are cells of `Change`, and `appliedRoles`/`commentUrl`/`closed` stay in `Apply`. **Fix** in `reference/chart.md`: "declare in each composite's and the root's `outputs` the files and variables its outcome names, written by its leaves". Have `static.mjs` warn when a composite's outcome names a key that is in none of its `outputs`.
4. **skill, low: `reference/agents.md:5` says that files the agent writes into the user's project "are outputs at the same relative paths".** That does not fit in-place edits of existing documents (`GLOSSARY.md`, ADRs) when the agent works in an empty folder (LOG.md:24). **Fix:** describe the pattern the session used: a checkout parameter (`repo`), edits made there, and a `docsUpdated` output that the rule checks against the dossier.
5. **skill, low: `check.sh` rewrites the session's `scripted/standins.json` without saying so.** It merges gated generator rows and reformats about 1000 lines (LOG.md:17). The rewrite is stable (19 Interpret rows before and after my two runs), but it is undocumented. **Fix:** document it in `reference/testing.md`, or write the generator rows to a separate file.
6. **engine, low: the D2/D5 scope findings ignore file inputs with `"required": false`.** Such an input is not counted as a read (`src/definitions/scopes.ts:456`), while a variable input is (LOG.md:12). **Fix:** count optional file inputs as reads, or say so in the D2/D5 messages.
7. **skill, low: real paths run one after another on a two-CPU machine** (`CHECK_JOBS` defaults to the CPUs less one; LOG.md:23). **Fix:** a higher default for `claude`/`codex` runs, which mostly wait on the network.
8. **scenario, low: the expectations allow a PR as a parameter or branch, but do not ask that a path evaluate one.** Both this session and the stand-ins have a `kind: pr` row that no path uses. **Fix:** add "a path that evaluates a PR (Diff in the dossier, the next step on the diff)" to `expectations.md` if that should count.
