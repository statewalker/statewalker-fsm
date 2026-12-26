# Evaluation: F1i1 / s6-to-tickets-skill

Evaluator rerun on 2026-12-26. Scripts frozen at `/tmp/claude-0/s/064936123472/scratchpad/f1/F1i1/s6-to-tickets-skill/eval/s6-to-tickets-skill/scripts`, CLI `packages/fsm.process/scripts/cli.mjs`, CHECK_JOBS=2. Copies: `a`, `b` (as exported); `c`, `d`, `d2`, `e` are **evaluator experiments** (see the end).

The work folder is F1's export: one process `ToTickets`, 11 leaves, five agent prompts, no `paths/`, no `scripted/`, no `cases.json`.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 2 | `cli validate a/processes`: `warning D1 ToTickets ToTickets: "ToTickets" scopes cells its states share without declaring them: file breakdown.md (Draft, Quiz); file exploration.md (Draft, Explore); file source-context.md (Draft, Explore, Gather)` then `valid: ToTickets`. `cli build` succeeds (`ToTickets 3a54baba…`), same warning. A warning only, but under `--strict` it is `ERROR VALID D1 (strict)` and `check.sh` stops at `VALIDATE FAILED` (exit 1). |
| C2 | 0 | No path exists. `check.sh --static --paths a` (and `b`, identical): `paths: not generated (validate --strict fails: check.sh would not run the paths)`. None of the expected ends (published, cancelled at the quiz, cycle sent back/failed, agent failing) is run. Proved statically: `12/12 states reached, 5 ends witnessed`, but 5 `RULE NO CASE` + 5 `RULE UNREACHED` (Gather, Explore, Draft, PublishIssue rules never hold in the generated cases). |
| C3 | 2 | MAPPING.md matches the chart, and every step of the source is there: gather (`Gather`, reference fetched with comments), optional explore (`Explore`, skip decided in its prompt), draft with the vertical-slice rules, expand–contract and the no-paths rule (`prompts/Draft.md`), quiz with granularity/edges/merge-split (`Quiz` message), publish branch (`ChooseTracker` → `WriteFiles` / `PublishIssue`), parent untouched, sub-issue, `ready-for-agent` (`readyLabel` default). Setup check (`ReadSetup`/`CheckSetup`/`TellSetup`) comes from the source's "should have been provided … If not, tell the user". `AskSource` comes from the expert's q3. Gaps: (1) Explore's "if not already explored" needs the conversation, but `conversation` is local to Gather (`logs/scopes.txt`: `var conversation local Gather (import)`), so the skip cannot be decided from data the state receives; (2) "Work the frontier" is replaced by a linear loop in `n` order, and MAPPING.md does not explain why that is equivalent ("one ticket per visit" only). One invented rule: an approval that carries feedback is refused (documented under Assumptions). |
| C4 | 2 | Right: people are `asks` (TellSetup, AskSource, Quiz), decisions are tables (ReadSetup, CheckSetup, ChooseTracker), agent work is prompts with tools (`Write` on Gather/Explore/Draft/WriteFiles; `Bash`, `WebFetch` on PublishIssue for the outside tracker), outside resources are start parameters, the per-ticket tracker publishing is a bounded self-loop in dependency order, and a cycle is caught (Draft rule `t.blockedBy.all(b, b >= 1 && b < t.n)`, so a cyclic draft goes to `revise`, then `checkFailed` after 3 rounds). Faults: no scripted stand-ins exported (check builds them only in `.home/_paths`); the 3 shared files are not declared (D1); the root declares no `outputs` although its outcome is about published tickets; Draft's redraft refers to `breakdown.md`/`tickets`, which are not among its inputs; there are no composites (see Hierarchy). Tiers and efforts below all fit. |
| C5 | 2 | Descriptions are imperatives, outcomes are checkable (e.g. WriteFiles: "Every approved ticket has its own file, <root>/<feature-slug>/issues/<NN>-<slug>.md"), and each event names one fact. The root outcome "otherwise no ticket is published" is false at `checkFailed`/`failed` after WriteFiles/PublishIssue has started. MAPPING.md and RESULT.md say so, but the outcome was not changed. |
| C6 | 3 | No hand-written code: every leaf is a declarative table, so nothing is imported. Loops: Quiz is driven by a person; PublishIssue is bounded by `outputs.issue.n == size(vars.issues) + 1 … < size(vars.tickets)`; `rounds.max: 3` on every agent. The `issues` append runs only when the issue number is the next one, so a repeat cannot add twice. The 4 `READ BEFORE WRITE` warnings are writes made sure by the producing rule (e.g. `unreadable` requires `problem`). |
| C7 | 0 | Nothing runs, so reproducibility cannot be shown. The static check is byte-identical on `a` and `b` (apart from the time line). In the experiment, the scripted runs on `d` and `d2` gave identical lines (see below). |
| C8 | 1 | `logs/metrics.json`: machine 687 s, expert wait 15 s, 7 agent calls, 1 rework (`Part1/Draft` 2 calls), 2 Check runs, no restarts, $2.14. Few attempts, but a dead end: Verify round 1 returned `fault` and sent the D1 to the only part, whose redraft could not fix a merge-level cell. Round 2 ended `unresolved`, and the run still ended `formalized` with `logs/check/exit.txt` = 1 (formalize-history.txt steps 15–26). |
| C9 | n/a as exported; **pass in the experiment** | As exported, `check.sh <copy> claude …` cannot start (VALIDATE FAILED). On the D1-fixed copy, with an evaluator-written path, it passed (see below). |

Total C1–C8: **12 / 24**.

## Expectations

- Sequence gather → explore → draft → quiz → publish: met (route of the real run: `ReadSetup -setupRead-> CheckSetup -configured-> Gather -gathered-> Explore -explored-> Draft -drafted-> Quiz -approved-> ChooseTracker -localFiles-> WriteFiles -published->`).
- Quiz loop driven by a person, feedback reaches the next draft, declining ends without publishing: met (`changesRequested` sets `feedback`, which is an input of Draft; `cancelled` on decline or `stop`).
- Drafting is agent work whose outputs are the tickets (title, blockedBy, build, criteria): met, in Draft's `tickets` schema. The wide-refactor sequence is only in the prompt, with no output of its own (acceptable).
- Publishing branches by tracker: met. Local files go to `<localTicketsRoot>/<featureSlug>/issues/<NN>-<slug>.md`; the rule checks the claimed path, not the file (recorded as residue). A real tracker is reached by an agent with Bash/WebFetch.
- Dependency order: met by numbering (every blocker has a smaller number). The loop is linear; MAPPING.md does not reason why that is enough.
- Blocking cycle caught: met (Draft rule, then revise, then `checkFailed`).
- Parent never written: met (PublishIssue prompt; sub-issue linking as the source asks).
- Ends: published, cancelled; cycle → checkFailed; agent → failed: all in the chart, **none run**.
- Outside resources as start inputs, tools listed: met (`conversation`, `reference`, `codebase`, `tracker`, `triageLabels`, `localTicketsRoot`, `readyLabel`).

## Agent states: tier and effort

| State | tier / effort | Fits? |
| --- | --- | --- |
| Gather | normal / low (own) | yes (fetch and copy; small would also do) |
| Explore | normal / medium (inherited from root) | yes |
| Draft | big / high (own) | yes (design of the breakdown) |
| WriteFiles | small / low (own) | yes (mechanical copy) |
| PublishIssue | normal / low (own) | yes (tracker calls by its doc) |

The real run used opus-5-6 for Draft, sonnet-5-6 for Gather and Explore, and haiku-5-5 for WriteFiles (job files `agent.*.1.json`).

"Where this state sits" from `d/.home/real-approve/runs/61bbc519…/instances/root/jobs/agent.Draft.1.json`:

> ## Where this state sits
> - Process ToTickets — Turn the source material into tickets the user approves, and publish them to the configured tracker. Expected outcome: When the user approved the breakdown, every approved ticket is published once, blockers first, as a local file or a tracker issue naming its blockers; otherwise no ticket is published.
>   - variable `conversation` = "Plan: add a CSV export to the reports page. …" — The plan, spec or discussion already in the conversation; may be absent.
>   - variable `tracker` = {"kind":"local",…} …, `codebase`, `localTicketsRoot`, `readyLabel` …

The context comes from the root's description and inputs, not from hand-written text. Draft does get `conversation` through the root, so Explore's gap is in the declared scope (`scopes.txt`), not in what the prompt shows.

## Path checks

There are no session or generated paths in the export, so there is nothing to judge for vacuity. The experiment's generated paths pin a `route`, which separates them; no `AMBIGUOUS` line appeared.

## Expert answers honoured

- q1 (setup missing ends the run after telling the user): yes, `CheckSetup:missing` → `TellSetup` → `setupMissing`.
- q2 (cancelled only on an explicit stop; a rejection is feedback): yes. `Quiz.cancelled` fires on decline or `decision == "stop"`, and a revise with no feedback becomes "draft a different one".
- q3 (unreadable reference: ask for a working one or pasted content, never guess, a stop is cancelled): yes, through `Gather:unreadable` → `AskSource` (`provided` → Gather, `cancelled`). Gather.md: "do not guess its content".

## Hierarchy

Flat: one part, `Ticketing`, at depth 1, no composites (`levels.json`: depth 1, 2 Part1 instances, both redrafts of the same part). The source has three phases that share data and would make real composites: context (Gather, AskSource, Explore share `source-context.md`), breakdown (Draft ⇄ Quiz share `breakdown.md` and `feedback`), and publish (ChooseTracker, WriteFiles, PublishIssue share `tickets` and `issues`). A flat chart is not wrong, but F1's fractal refinement did nothing here, and no outputs flow up to the root.

## Evaluator experiments (clearly not the export)

1. **D1 fixed only** (copy `c`: the three files added to the root's `cells.files`). `validate` reports `valid: ToTickets`. `check.sh --static --paths`: `static: ok, 14 warning(s)`; `paths: 1 generated (1 pass, 0 fail), 18 not generated; ends 1/3, decision branches 1/13`. Only `gen-setupMissing` PASS. Every other target says `not generated … (ToTickets/CheckSetup: the simulated data takes missing, not configured (the route's earlier inputs decide it))`. The default `check.sh` then stops at `LAYERS FAILED` (RULE NO CASE on Draft and on PublishIssue's two rules).
2. **Plus seed params** (copy `d`: a hand path giving `tracker: {kind: local}`, `triageLabels`). The static copy generated 2 more paths, both passing: `gen-cancelled` (AskSource loop) and `gen-checkFailed` (Draft revise ×3). `published`, the Quiz loop and both tracker branches are still not generated (`ToTickets/Draft: no schema-minimal output of its agent takes drafted`). Run by the default check with `CHECK_LAYERS=0`, those two fail with `got failed`, because their stand-in rows were merged only into `.home/_paths`. Two runs (`d`, `d2`) gave identical lines.
3. **Plus `examples`** on tracker/triageLabels (copy `e`): no change, because `smoke.mjs` never reads `examples`.
4. **C9, real agent** (copy `d`, path `paths/real-approve.json` written by the evaluator: local tracker, a three-line plan, `$FIXTURES` codebase, the Quiz approved; `CHECK_LAYERS=0`, PATH with F1's harness shim): `PASS real-approve (published)`. Agents: Gather, Explore, Draft and WriteFiles; PublishIssue was not run. They wrote `.scratch/report-csv-export/issues/01-show-report-for-date-range.md` (Blocked by: None) and `02-export-report-as-csv.md` (Blocked by: 1), both in the source's template with `**Status:** ready-for-agent`, numbered in dependency order. `breakdown.md` is a numbered list with Title, Blocked by and What it delivers, plus assumptions to confirm. The codebase is unchanged (`diff -r fixtures world`: only `.scratch` added). Draft's rule held on its first round, so the rules that are unproved statically are satisfiable.

## Findings

See `evaluation.json` for each finding's target, severity and fix. In short:

1. **engine/F1, high:** the merge left the shared files undeclared (D1), so nothing ran. Verify sent a merge-level fault to the part, and the run ended `formalized` with an unresolved error.
2. **skill, high:** `smoke.mjs` cannot generate past a decision whose inputs were set from params by an earlier state, and it ignores schema `examples`.
3. **skill, medium:** agent rules that read several inputs have no `cases.json`, so the default check stops at LAYERS FAILED and the generator stops at Draft.
4. **engine/F1, medium:** one part, no composites, no root outputs.
5. **engine/F1, medium:** prompts name data the state does not get (Explore reads `conversation`; Draft's redraft reads `breakdown.md`/`tickets`).
6. **skill, low:** the MAPPING lint lists 6 events missing from MAPPING.md. There are no `FRICTION:` lines in the run's logs.

## Top three changes to F1 (under `alternatives/F1-fractal-hfsm/src/`)

1. **`lib/merge.ts` / `lib/f1.ts`, `fractal/handlers.ts` (Verify), `fractal/triggers.ts`:** declare shared files in the cells at merge. Commit 405f84d1 added this at 18:06, after this run (18:01); re-run s6 to confirm it. Send a merge-level finding (D1 on the root) to Merge, not to a part. End an `unresolved` verdict with its own end instead of `formalized`.
2. **`prompts/part/Draft.md` + `tools/harness.mjs`:** each part must make its main end generable: `cases.json` for each agent rule that reads several inputs, and a seed `params` for parameters a decision depends on. The harness runs `check.sh --static --paths` on the part and fails it when the part's main exit is "not generated". This needs the smoke.mjs fix above, because `examples` alone are ignored.
3. **`prompts/fractal/Rough.md`:** count the states the steps will need, not the steps themselves (here 5 steps became 11 states), and split by the source's numbered sections into parts or phases with composites. Require `outputs` for what the root outcome names (tickets, localFiles/issues), so that outputs flow up.
