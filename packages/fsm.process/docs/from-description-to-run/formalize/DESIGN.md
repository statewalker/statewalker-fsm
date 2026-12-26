# Formalize: a process that turns a written process into an FSM process library

The skill `fsm-process-from-description` is one long document an agent reads up front and then applies as a whole. **Formalize** is the same work as a process run by `@statewalker/fsm.process`. It is split into stages, each with a short prompt of its own, and a code check after each stage sends the work back with a reason. Independent stages run in parallel. Gaps in the source become explicit questions, which an owner answers.

## States are facts

A state is what is true of the entity the process is about while the process is in it, constant until the state changes. It is one of two things, or both:
- a **label**: the entity's stage in its lifecycle (`active`, `outdated`, `adult`), which the transition sets and nothing else needs to observe;
- **characteristics** an observer can check on the entity: an engine is on while it turns; a document is approved while its first page carries a signature.

An **event** is an observable fact of its own, and need not be a characteristic of either state. It may be:
- a measured time: 30 days since publication turn an `active` document `outdated`;
- a measure crossing a threshold: a teenager becomes an `adult` at 20 years of age;
- an act or a signal: a person's answer, a reply from an outside system, a check's verdict on a file.

The event's fact is what triggers the change; the new state's label or characteristics are what the change leaves.

So every state in the model holds:
- `holds`: its `label`, and the `facts` observable on the entity while in it (none for a pure label);
- `outcome`: what the state's work leaves true when it ends.

A resting state of a lifecycle (Active, Outdated) has `holds` and no work. A working step of a workflow (Draft the report) has an `outcome` that becomes the next state's `holds`. Two states in sequence differ in their label or their facts: if nothing changes, they are one state.

A process is one of two kinds, or both nested:
- a **lifecycle**: the states of one entity (a request: submitted, under review, approved, ordered);
- a **workflow**: a sequence of stages that produce or change entities (gather, draft, review, publish).

A workflow's stage may drive an entity's lifecycle, and a lifecycle's state may contain a workflow.

This file is the source for building Formalize itself: it is converted with the skill like any other source (`processes/`, `paths/`, `MAPPING.md` beside it).

## Inputs and result

Start parameters, all host paths except `answerer`:
- `source`: the written process (a procedure, a runbook, or an agent skill's `SKILL.md`).
- `target`: the folder the result is exported to (created if missing).
- `fsmCli`: the engine's CLI script (`packages/fsm.process/scripts/cli.mjs`).
- `checkScript`: the skill's `scripts/check.sh`.
- `ownerNotes` (optional): a file of what the process's owner knows beyond the source.
- `answerer`: `agent` (the default: an agent answers the questions as the owner would) or `person` (a form asks a person).
- (v1 final) no `style`: the libraries Formalize writes are **CEL events tables only**, never code. The fz6 experiment's `style: code` and its Code child are gone (LOG.md, "v1 final (tables only)"); what a table cannot express is a **departure** (`out/logs/residue.json`, `kind: "departure"`, the reading the table keeps), listed in `RESULT.md`, and asked in Gaps when it changes a route (`routes: true`: `Validate` `departures` → Model, question `gap:departure:<Process>/<State>`).
- `checkDeadline` (v1 final, optional, epoch ms): when the check must end; past it `Check` stops (`deadlinePassed`) and the run reports what it has.

The result is a **work folder** exported to `target`, in the skill's layout:
- `MAPPING.md`: one row per stage of the source, the Cast and the Goals;
- `processes/<Name>/`: chart, triggers, handlers, prompts, scripted stand-ins;
- `paths/`, `fixtures/`;
- `RESULT.md`: the paths run and their ends, the assumptions made, the questions asked and their answers, and what is untested.

The run's own files hold the model the stages build: `source.md`, `model/*.json` and `out/` (the work folder before export).

## Phases and context (the hierarchy rule)

A process is a hierarchy of states, and what a state needs from the work before it travels through that hierarchy: its leaves write what their composite declares as `outputs`, and every agent call is shown its ancestors' descriptions, outcomes and declared inputs ("Where this state sits", the engine's). This holds for Formalize and for the libraries it writes.

- **Formalize** groups its stages by shared data (v1 final, data scopes): two composites, **Model** (Analyse, Gaps and the questions loop: its states share the rounds, the asked questions and the owner's answers, declared in its `cells`; `model/model.json`, `model/questions.json`, `model/answers.json` handed up) and **Draw** (fz8, top-down: Plan, Slice, Detail, Merge, Validate, GapReview: they share the send-back variables (`detailRedo`, `detailReasons`, `stateToPhase`, `triesDesign`, `gapRounds`) and `out/logs/merge.json`; `model/plan.json`, `model/events.json`, the charts, `out/logs/residue.json`, `processes` handed up). The other stages are the root's own states (Intake, NumberLines, Inventory; Build, Assemble; Check, CheckTimedOut, Verify; Measure, Report, Outcome): the former `Read`, `Make`, `Prove` and `Finish` composites shared no cell of their own or hid almost nothing of what crossed them (`cli validate --strict`: D5), so they went, and the cells the root's states share are declared in the root's `cells`. The root declares the run's settings (`fsmCli`, `skillDir`, `checkScript`, `checkDeadline`) as its inputs, so every agent call sees them. Send-backs enter Draw at Slice (Verify's and Check's `toChart`, Build's `chartFault`), which redoes only the phases the reason names; `toPaths` goes to Build. `cli validate --strict processes` is clean on Formalize and its children (each child declares the files its Prepare writes and its states share in its root's `cells`).
- **A spawned child** is told nothing by hand: its agents see the spawning state (Analyse, Build) and the root, and its process description says its part of that state's outcome. Its parameters are its round and, on a redo, `previous` (`{ result, reason }`); Detail's are its phase, its files (the plan, its contract, its source lines, its model slice), the reason, the round and the tools' paths, and its root declares each as an input (fz8, the coordinator's fz6/s5 finding 2).
- **The libraries Formalize writes** follow the same rule (Plan.md, WritePhase's prompt, the skill's `reference/chart.md`): **group by shared data**. States go in a composite only when they share cells: a variable or file two states use is declared in the `cells` of their nearest common parent (or the root), a cell one state uses stays local to it; a group whose states read most of the record from outside or write most of what they produce up hides nothing (D5) and is ungrouped or regrouped. Every state declares its reads (`inputs`) and writes (`outputs`, both for an update, `creates: true` on the one that first produces a cell); every cell read has a writer, a parameter or an import (D3); every child process declares its interface (`parameters`, `imports`, `exports`; children of one spawn write paths keyed by a parameter bound to the item, or `merge: true`, X1). Plan lists each source stage with what its states `share`, and Merge's `stageSeams` asks a composite for a stage that shares cells (fz6/s5's flat chart of eight leaves), never for one that shares none. **Validate** runs `cli validate --strict` (each D or X warning one send-back line to the phase it names) and its lint refuses a composite with no outputs, a composite of one state, a spawned child's root with neither outputs nor `exports`, a child root not declaring a manifest parameter as an input or a spawn not giving a required one, a composite (the root too) with no description or outcome, and an agent prompt reading an instance variable no ancestor declares as input. **Report** puts `cli sequence out/processes` (a Mermaid sequence diagram of the processes' interactions, read off the definitions) in RESULT.md.
- **Grouping** (fz8, the user's hypothesis): the start parameter `grouping` (`phases`, `deep`) is gone (v1 final, data scopes): GROUPING.md found `deep` made libraries 1.2 to 2 times larger with no gain, and the data-scope rule above replaces both modes.
- **Model tiers and effort** (fz7, the user's rule): every agent state, in Formalize and in the libraries it writes, says which kind of model runs it (`agent.tier`: `edge`, `small`, `normal`, `big`) and with which effort (`agent.effort`: `low`, `medium`, `high`), its own or inherited from a composite or the root, never a vendor's `agent.model` (Formalize's own choices: "Models by stage"). **Validate**'s lint refuses an agent state of a written library with no tier or effort (inherited ones count) and any `agent.model`; **Measure** counts each process's agent states by tier and by effort in `out/logs/code-size.json` (`byTier`, `byEffort`).

## Stages

Every agent stage is followed by its **check**, a code trigger over the stage's JSON. A failed check sends the work back to the stage with the reason, as `facts.reason`. After the third failure the run ends `checkFailed` and names the stage and its reason.

1. **Intake.** Copy the source into `source.md` and number its lines. Done when `source.md` holds the source's text unchanged.

2. **Inventory.** Find every element the source names, each with the exact text it comes from. `model/inventory.json`:
   - `items`: `{ id, kind, text, quote }`. `kind` is one of `entity`, `step`, `decision`, `wait`, `loop`, `end`, `actor`, `artifact`, `system`, `rule`, `context`; `quote` is the source's exact words. An `entity` is a thing whose state the source tracks (a request, a document, an issue), with the characteristics the source observes on it (`facts: [...]`).
   - `processes`: `{ name, kind: lifecycle|workflow, entity?, from: [item ids] }`: each entity with states of its own is a lifecycle, and each sequence of stages producing or changing entities is a workflow.
   - `lines`: for each non-blank line of `source.md`, `{ line, items: [ids] }` or `{ line, ignored: "<reason>" }`.

   **Check:**
   - every quote occurs in `source.md`, whitespace normalised;
   - every non-blank line is covered or ignored with a reason;
   - every item is covered by some line;
   - every process names its items, and every lifecycle names an `entity` item.

3. **Analyse**, four children in parallel, each with its own small FSM (agent, check, revise). Each reads `source.md`, `model/inventory.json` and `model/answers.json` (empty before the first round). Each writes one file, holding the field `questions` (`{ id, about, question, options? }`) for what the source leaves open.
   - **Cast** → `model/cast.json`. `roles` are `{ name, kind: person|agent|service, from: [item ids], starts?, outOfRun?, assumed? }`. A role is one job, never a person's name. Alternatives for one act share a role (`a / b`). The role that starts the run is marked. A role an end hands to is `outOfRun`.

     Check: every `actor` item belongs to some role, and exactly one role `starts`.
   - **Data** → `model/data.json`. `parameters` (`{ name, type, from }`), `variables` and `files` (`{ name | path, producedBy, usedBy }`, by step item id).

     Check: everything used is produced or is a parameter, and everything produced is used or is a result of the run.
   - **Outside** → `model/outside.json`. `systems` are `{ name, from, actions: [{ name, writes }], capabilities, fake }`: what the run reads or changes outside itself, what each can do (learned before the first write), and how a test fakes it.

     Check: every `system` item has an entry, and every writing action names its step.
   - **States** → `model/states.json`. `states` are `{ id, process, from: [item ids], kind: person|agent|code|decision|wait|rest|perItem|parallel, role, description, holds, outcome }`. `holds` is `{ label, facts: [...] }`: the entity's stage and its observable characteristics while in the state (`rest`: a lifecycle state the entity stays in until an event); `outcome` is what the state's work leaves true (empty for `rest`). `ends` are `{ name, from, requires }`, and `loops` are `{ from, back, bound, item }`. An outcome is a fact a trigger can check in a file or variable, true on every route in, and says only what the source says: a condition of the analyst's own reading ("the edit must differ from what was sent back") is a question (`states:condition:<State>`), never a rule. An end is named for its result, and results the caller acts on differently are different ends.

     Check: every `step`, `decision` and `wait` item has a state; every `end` item has an end; every `loop` item has a loop, with a whole-number bound unless a person can leave it (`bound: null`) or an answer says it has no limit; every non-code state has a role; every state has `holds` with a label, and no two states in sequence have the same `holds`.

   The join waits for all four. A child that fails ends the run `childFailed`.

   After a round of questions, only the analyses the answers touch run again: a child's own question by its id's prefix (`cast:`, `data:`, `outside:`, `states:`), a gap (`gap:<type>:<item>`) by the item it names (a state, a role, a parameter, variable or file, a system, an inventory item by its kind), else by its type. States runs again whenever another does, since it reads their parts; the other kinds keep their results. A redo of States (step 4) runs States alone.

4. **Gaps** (code). Merge the four files into `model/model.json` and detect what is missing. Each gap becomes a question, added to those the children asked:
   - a state with no role, or a role with no state that no step names (a role a `step`, `decision` or `wait` item names but no state has is the States child's omission: States runs again with that reason, a round of its own within the rounds of step 5; the question's default keeps the role, never drops it);
   - a decision with fewer than two ways out, or with no condition it reads;
   - a loop no person can leave with no bound;
   - an end the source names that no state reaches, or a state with no way to an end;
   - a file or variable used and never produced;
   - an outside write with no state;
   - a person's step with no answer for a decline;
   - a decline whose end contradicts the route so far: a person's decline after earlier approvals ending on the end of an earlier refusal (the order step declined after every approval would end `rejected`) is asked, that end (the default, as States' `states:decline-after:<State>` keeps the source's nearest end) or one of its own, and not again when States already asked it;
   - a departure (what the tables cannot express) that changes a route: keep the library's reading, or change the route as the answer says;
   - two sentences deciding one case differently (`rule` items the States child marked `conflicts`).

   Questions already answered in `model/answers.json` are dropped. A question two stages ask is asked once, except a conflict (`gap:conflict:*`), which is never merged with another stage's question. **Done** when `model/questions.json` lists the open questions, each with the item it concerns.

5. **Clarify**, while questions are open and fewer than three analysis rounds have run; questions still open after the last analysis round are asked in one more round (`askLast`), whose answers go straight into the model with no analysis after them, never assumed unasked:
   - `answerer` `agent`: an **Owner** agent answers each question from the source and `ownerNotes`. Where neither settles it, it answers `assume: <the choice it recommends>`, with the reason.
   - `answerer` `person`: a form addressed to the owner shows the questions; the owner answers or declines each.

   Answers are appended to `model/answers.json`, and the run goes back to **Analyse** with them. With no question open the run goes on; after the last analysis round, the open questions are asked once more and answered into the model. Answers marked `assume` are listed in `RESULT.md`.

6. **Plan** (fz8, top-down; `normal`/`high`). From `source.lines.md` and `model/model.json`, `model/plan.json`:
   - `process`, `description`, `outcome`, `outputs` (the root's), `agent` (the root's tier and effort);
   - `workflows`: `{ name, purpose, entity, driver, ends, becomes: root|composite|child }`;
   - `lifecycles`: `{ entity, states, transitions: [{ from, to, drivenBy: { phase, step, event } | outside }], driver, becomes: tracked|composite|child|data, variable? }`; a lifecycle no step of the run moves is `data`; a `tracked` one names the `variable` its driving steps write (checked by the merge, `lifecycleUnwritten`); a lifecycle whose transitions are exactly the one workflow's route is that workflow, not listed (v1 final, fz8/s1). A single-entity, single-driver source has a short form: one workflow, no lifecycle, one phase, no seams;
   - `phases`: `{ id, kind: composite|child, purpose, outcome, roles, sourceLines, items, states, stages: [{ name, lines, states }], inputs, outputs, exits: [{ event, meaning, to }] }`; one phase for a small library (then Detail runs once and its state is the root);
   - `contracts`: `parameters` (`{ name, schema, description, default? }`) and `variables` (`{ name, schema, description, producedBy, usedBy }`), only what crosses a phase boundary;
   - `transitions` (the top-level routes, `""` for an end), `ends` (`{ name, requires }`), `seams` (`{ kind: drives|event|data, from, to, what, event?, data? }`).

   **Check** (`planProblems`, `lib/merge.ts`): the process is PascalCase and has a description and an outcome; at least one phase, ids unique and PascalCase; every workflow has a purpose, a driver and ends; every lifecycle has states and a driver (a workflow or a phase) or is `data`, and each transition of a driven lifecycle a `drivenBy.phase` or `outside`; every phase has a purpose, an outcome, exits and `inputs`/`outputs` arrays; exits are camelCase, not the engine's, and routed; every input is a parameter or a typed variable another phase outputs, every output a typed variable; one entry transition, every target a phase or `""` with the end in `ends`; every model state in exactly one phase; every seam says `what`. Bounded (`triesPlan`).

7. **Detail, Merge and Gap review.**
   - **Slice** (code) gives each phase its files: the plan, `context.json` (`contextOf`: its phase, its variables and parameters with schemas, its roles, the lifecycles it drives, the seams touching it, how it is entered, the siblings' purposes and exits), its excerpt of `source.lines.md` by `sourceLines` (the whole source with one phase), its slice of the model (`modelSlice`: its states, the ends it reaches, its loops, `states.elsewhere` and `states.exits`), the seeded declines (`seededDeclines`: a `declined` row for each person's state with none, where the model gives the `to`), and, on a redo, its last fragment under `previous/` with the reason. On a send-back only the phases at fault are redone (`detailRedo`, or the phases a later reason names through `stateToPhase`).
   - **Detail** (a table leaf with `spawn`): one child `Detail` per phase, keyed `phase-<id>-v<visit>`, `skipIf: !item.redo`, all at once. The child's `Prepare` writes the files and `tools/harness.mjs`; **WritePhase** (`normal`/`high`, Bash) writes the phase's `events.json` (the old Events stage's facts, `observedOn`, `measure`, senders, `when`/`set` in CEL, `answer`), `phase.json` (the phase as one composite of the old Chart's tables, prompts' tiers and effort, `rounds`, forms with `${}` and `defaults`, `spawn`, `write`), `prompts/`, `children/<Name>/` for a child process, the departures (`residue.json`, only what no table can express), and validates it alone (the harness wraps it in `<Phase>Alone`, a Seed leaf setting its inputs from start parameters, or with one phase makes it the root). Its check: the state exists with states and an entry; with several phases its key is the phase id and its exits are the plan's; the old Events check on the slice (one fact per event, senders, clocks, every way out, every person's decline, an event whose `when` tests `status == "declined"` counting whatever its name); the old Chart check on the harness's validate output (clean: every leaf has a table). `Publish` shares `phases/<id>.json`. A child ending on its bound makes Detail `checkFailed`; a child's failure `childFailed`.
   - **Merge** (code, `mergeLibrary` in `lib/merge.ts`, ported from the study's `merge.mjs`): assembles the fragments into `out/processes/<Name>/` (the root from the plan's transitions, ends and outputs, the engine's exits added; with one phase the fragment's state is the root), the manifest from the plan's parameters and the fragments', the prompts and child processes, `model/events.json` (rows tagged with their phase) and `out/logs/residue.json`, and checks the seams: every phase has a fragment; its key, a constant or a state key used twice, a role the plan does not give it, a schema differing from the contract's, a child process two phases write; every exit of the plan is an event out of the phase and no other leaves it (`exitMissing`, `exitExtra`); the entry; every input it reads (`vars.X`, its `inputs`) is in its contract and produced on every route that reaches it (`inputUnplanned`, `inputUnproduced`: a data-flow fixpoint over the root's routes), every output it promises written (`outputMissing`); every route target exists; an event one phase's seam names is sent by it (`eventSeam`); every end reached; and every source stage of two or more states grouped alone by a composite (`stageSeams`, `stageFlat`). It writes `out/logs/merge.json` (the seams, `stateToPhase`, each phase's round) and the charts' texts (`out/logs/chart-texts.json`, as ChartTexts did). Faults go back to their phases (`sendBack` → Slice, `detailRedo`, `detailReasons`), one counter (`triesDesign`) for Merge and Validate, `checkFailed` on the third.
   - **Validate** (`small`/`low`, one `cli validate --strict`, then the layers): its trigger turns each data-scope warning (D1–D5, X1–X3) into a send-back line and runs the old Chart and ChartTexts lints on the merged library (no warning or error at all; every leaf a table, departures only of kind `departure` naming nothing a table expresses; tables, outputs, `rounds`, prompts; the event lint of `scripts/mapping.mjs` ported; parameter defaults in texts; the hierarchy, tier and invented-condition lints) and sends each fault to the phase whose states it names. `valid` goes on to Gap review, unless the plan has one workflow, one phase and no seams (`single`, straight to Build: nothing between phases to review); an unasked departure that changes a route goes to Gaps first (`departures`); on a later round `checked` (or `kept` for a text-only fix) goes straight to Build.
   - **GapReview** (`normal`/`medium`): the hypothesis study's interaction pass as a review of the merged library: missing interactions, declines, loops and data exchanges against the source, in `model/gap-review.json` (`{ interactions, phases: { <id>: [{ kind, what, lines }] } }`). A non-empty list sends those phases back to Detail once (`gapRounds`); otherwise `reviewed`.

8. **Build**: the Paths child, once per round that redoes the paths or changes the chart's routes (`chartSignature`); it never writes code:
   - **Paths**: since v1 final (layered verification) it writes only what the layers cannot prove (VERIFICATION.md). Its brief (`model/brief.md`, written by Prepare) lists what is **proved without a run**: the covering routes of each process (`out/logs/check/routes.json`, layer 1: every state reached, every exit leading somewhere, up to the loop bounds) and every table rule (layer 2: `cases.mjs` over generated cases); the **data-flow crossings** (`out/logs/check/paths-needed.json`: a variable, file or spawn parameter one state writes and a later one reads, each checked by some path or `NEEDED`); and the **cases to write** (a rule reading several inputs together, a `RULE NO CASE` of `out/logs/layers.txt`). It writes `out/paths/*.json` and `out/fixtures/`: one happy path; a path checking each NEEDED crossing (named in `model/paths.json`'s `crossings`, or `untaken` with a reason); every state/event pair an expert's answer decided; the repeat of each loop through a person (the same question twice, the work back unchanged, an edit form pre-filled from `vars` resubmitted with exactly those values); a `childFailed` path for a spawned child; for a library with agent states, `real-*` paths. It writes `out/processes/cases.json` for the cases to write, and the **stand-ins as data**: `out/processes/<Name>/scripted/standins.json`, rows per agent state (`when` on inputs, the reason or a file, `attempt`, `files`, `outputs` with `event`, `ask`, `fail`), which layer 2 also evaluates. No decline, bound, send-back or re-ask path is generated or asked for any more: the routes and cases prove them. Stub skills an agent uses go in the fixture folder its prompt reads them from (`<repository>/.claude/skills/<name>/SKILL.md`). Agents keep scratch files in `./.scratch/` of their own folder, never in `/tmp`. In a later round after a chart change, the Paths child is told which states changed and reruns only the paths through them; when the change touches no route, ask, rule, spawn, write or rounds (`chartSignature`), Build keeps the paths and runs no Paths child. A chart fault the formalizer proved is returned as `chartFault` (`paths`, `reason`, `fix`) and goes to Draw before Verify (`Build` `chartFault` → Slice, at most twice). WritePaths runs on the `normal` tier, effort `low`, and reads no engine source, `check.sh`, `trace.mjs` or player. Done when the happy path, every NEEDED crossing, each expert answer and each person loop's repeat have a path, each agent state its rows, and each rule the brief lists a case.
   - Then Formalize copies the paths' files into `out/` (removing what the previous round wrote and this one no longer names) and writes the **fixed player**, the skill's `scripts/standins.ts` verbatim as `lib/standins.ts`, with `scripted/index.ts` naming each agent state (`export const Draft = play("Draft")`).
   - There is no Code child: a library is its tables, its prompts and the stand-ins as data, played by the fixed player.

9. **The layers, then Check, then Verify.** Validate, once the library is valid, runs `check.sh --routes --cases --paths-needed out` into `out/logs/layers.txt` (with `out/logs/check/routes.json` and `paths-needed.json`); its trigger turns each `ROUTE …` or `RULE …` line into a problem sent to the phase whose state it names (the phase's Detail, with the leaf and the case), and raises a bounded problem when the layers did not run. The full check runs the same layers before any path and stops with `LAYERS FAILED`; Check's trigger routes that summary itself, never through Verify: a route or rule fault → `toChart` (Draw, Slice: the phases it names), a rule that needs a hand case only → `toPaths` (Build's Paths child writes `out/processes/cases.json`), the same lines twice over an unchanged library → `roundsOut` (Report, `unverified`); one round counter (`verifyRounds`) with Verify. `Check` (`small` tier, `low` effort) starts `checkScript out` in the background once per round and polls its `exit.txt` every 10 s (the Bash tool's 10-minute cap held a foreground call: fz7c/s1); `CHECK_LIMIT=120` a path, no early stop of the whole check; `CHECK_JOBS` paths at a time, default the CPUs less one, the CLI bundled once; a path waiting on a form whose scripted answers were all played, or on an answered form no rule took, stops at once; a path **waiting on nothing** (no open form, no running job, no armed timer for about 6 quiet seconds) stops as `NOT ENDED <path> (… waits on nothing: <state>)`, its inspect lines under it in the summary) and keeps its summary in `out/logs/check/summary.txt` and the per-path logs `out/logs/check/<path>.txt` (Check's outputs, so Verify sees them). Past `checkDeadline` or the leaf's timeout, **CheckTimedOut** marks the summary `CHECK TIMED OUT`, sets `verified` false and the run goes to Report: the work so far is exported and `RESULT.md` names the timeout (`## Unverified`). ; after a chart-only fix it runs the paths the verdict named first, and the full set only once they pass. `Verify` never runs the check: it reads only the summary and the failing paths' traces. A failing path goes back to the stage at fault: a wrong route or end to **Draw** (Slice: the phases whose states it names), a wrong check to Build's Paths child. When every failing path is NOT ENDED in one state (forms not opening, a missing rule or trigger) it is a **structural fault** of the chart: never "no defect found", never sent back unchanged (Verify's check refuses both). The same send-back (fault, failing lines and library digest) twice with no change made goes to Report as `unverified`. When every path passed and only lint lines remain (texts), the work goes back to the phases' Detail to reword them in place, and the paths are kept: the run comes back to Verify without Build. At most three rounds.

   **Check:** `routes: ok` and `cases: ok`, then every path prints PASS, with no `AMBIGUOUS` line and no lint line. After the third round the run goes on to Report and ends `unverified`.

10. **Measure** (code). `out/logs/size.json`: per process the table leaves (and any leaf without one), the rules, the stand-in rows, the uses of `${}`, `spawn` and `write`, and the agent states by tier and effort. `out/logs/coverage.json`: the `state:event` pairs each path took (from `logs/check/<path>.trace.json`, which Verify declares as its outputs), those no path took, the agent states and the `real-*` paths. A passing path with no trace fails the run (`untraced`).

11. **Report.** Write `out/MAPPING.md` (stage rows with the source's quotes, `Cast`, `Goals`) and `out/RESULT.md` from the model, the events, the answers (each with its question's text), the charts' keys and texts collected by Merge, and the check's summary, never the code; a `## Verification layers` section from `out/logs/layers.txt` (the routes, cases and paths-needed lines and each NEEDED crossing; agents measured only by real-* runs), a coverage and a library section (`Tables only: …`) from step 10's files, the departures, a real-agent run suggested only when the library has agent states and a `real-*` path, the work folder's files named without `out/`; lint `MAPPING.md` and put the lint's line in the summary in place of the check's `MAPPING.md` lines (written before `MAPPING.md` existed); then copy `out/` to `target`.

    **Check:** both files exist, every end and loop of the model is named in `MAPPING.md`, the lint printed `MAPPING.md: ok`, and the summary holds it, none of its earlier `MAPPING.md` lines.

## Ends

- `formalized`: every path passed and the result is exported.
- `unverified`: Verify's rounds ran out; the result is exported, and `RESULT.md` names the failing paths.
- `checkFailed`: a stage's check failed three times; the run names the stage and its last reason.
- `childFailed`, `failed`, `timedOut`: the engine's own failures.

## Prompts

Each agent stage's prompt holds only the rules that stage needs, taken from the skill's `SKILL.md` and `reference/*.md`, and the JSON shape it writes. No prompt holds the whole skill. The rules each stage takes:

| stage | rules |
|---|---|
| Cast | SKILL step 1's Cast; people.md roles |
| States | SKILL step 2; chart.md outcomes and ends; agents.md's agent-skill paragraph |
| Plan | the hierarchy study's variant L (workflows, lifecycles, phases, contracts, seams); chart.md ends |
| WritePhase (Detail) | chart.md events, "an event is one fact"; people.md declines; agents.md bounded checks; tables.md (events tables, `${}`, `spawn`, `write`, departures); one table example (Newsletter with NewsSection, else Proposal) |
| GapReview | the hypothesis study's interaction pass (missing interactions, declines, loops, data exchanges) |
| Paths | testing.md; each branch file's Paths section; the player's rows |

Agent stages declare `Read`, `Write` and `read_data`, and `Bash` where they run `fsmCli` or `checkScript`.

## Models by stage

Each agent stage asks for a kind of model and an effort (`agent.tier`, `agent.effort`; `docs/authoring.md`, "Model tiers and effort"), never a vendor's model: the cheapest that does its work well. They are inherited along the state path, so the root sets the common pair and few states override it: the root `normal`/`medium`, `Read` effort `low`, `Intake` tier `small`, `Owner` tier `big`, `Plan` effort `high`, `Validate` and `Check` `small`/`low`, Detail's root `normal`/`high`; each child process sets its own on its root. The claude preset maps `small` to Haiku, `normal` to Sonnet and `big` to Opus, so the models are today's. Cost per stage is measured in each run's `logs/metrics.json`, by model; the agent call's record keeps the tier and effort.

| stage | tier | effort | could later be | reason |
|---|---|---|---|---|
| Intake | `small` | `low` (Read) | `edge` | it copies two files with `cp` and compares them: no judgment |
| Inventory | `normal` (root) | `low` (Read) | `small` | listing against the source, checked in code and sent back with a reason; PERFORMANCE.md §4: a smaller model helps only listing stages |
| Cast, Data, Outside | `normal` (child root) | `medium` | `small` | listing and classifying, each checked in code; 5–30 s a call, nearly all generation (PERFORMANCE.md §2) |
| Plan | `normal` (root) | `high` | – | design of the whole: the phases, contracts and seams every detail call keeps; fz8 trial: see LOG.md |
| Detail (WritePhase) | `normal` (child root) | `high` | `small`? for a phase of a few states | design of one phase from its slice: the old Events and Chart, in parallel; a phase's call reads only its lines and its contract, so a smaller model is the first to try here |
| Validate | `small` | `low` | `edge` | one shell command; the lints are code |
| GapReview | `normal` (root) | `medium` | – | judgment against the source: what the merged library leaves out |
| Paths (WritePaths) | `normal` (child root) | `low` | – | v1 final (layered verification): the layers prove routes, loops, bounds, declines and re-asks, so it writes the happy path, the data-flow crossings no path checks, expert answers, person-loop repeats and hand cases (on fz6/s3, `paths-needed` keeps 7 of 28 paths) |
| Check | `small` | `low` | `edge` | one shell command; no judgment (the engine has no command job on the CLI host, so an agent runs it) |
| Verify | `normal` (root) | `medium` | – | it names the stage at fault from the summary and the traces (judgment against rules); the routing is code |
| Report | `normal` (root) | `medium` | `small` | it writes tables from JSON, linted by the skill's script until clean |
| Owner | `big` | `medium` | `normal` | it answers for the owner from the source; real runs use the expert (a person's answer), so it runs only with the agent answerer |
| States | `big` (child root) | `high` | `normal`? | design: the states, their facts, ends and loops; the slowest Analyse child, on the critical path (PERFORMANCE.md §2); untried on Sonnet, as Chart was before fz6 |

The scripted stand-ins ignore the model, so the paths do not depend on it.

## How it is tested

- **Scripted paths** run Formalize on a short sample source with stand-ins, through every end, the question loop twice, a check's bound, Verify sending back to Build, a check stopped by its deadline and a run waiting on nothing; and through the layers: a rule fault Validate sends to Detail (`layers-validate`), a route fault the check sends to the chart (`layers-route`) or, repeated, to Report (`layers-rounds-out`), a rule that needs a hand case sent to Paths (`layers-case`), a NEEDED crossing the paths' check refuses until a path names it (`crossing-sendback`).
- **The real comparison** runs Formalize with the real agent on scenarios s1 and s3, through the engine CLI (`start`, `inspect`, `answer` with `--agent claude`), with `answerer: person` and no `ownerNotes`.
  - The Clarify form is answered by an **expert**: a separate agent with a fresh context, outside the run. It reads only the source and the form's questions, and answers as the process's owner would: `fact` where the text or common practice settles a question, `assume` with its reason otherwise.
  - Its answers are recorded with the run. Each export is scored by the evaluator of `evals/criteria.md`, against the skill's sessions of iterations 16 and 17 on the same scenarios: score, wall time, agent calls, and questions asked and how they were settled.
