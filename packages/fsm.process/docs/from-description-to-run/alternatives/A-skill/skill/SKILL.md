---
name: fsm-process-from-description
description: Turn a written process (a procedure, checklist, runbook or agent skill such as a SKILL.md) into a running @statewalker/fsm.process process library, validated, proved statically and smoke-run. Use when asked to formalize, model or automate a process as an FSM process, or to convert a skill into one.
---

# From a process description to a running FSM process (v22)

You turn a **source** into a **process library**: one folder per process (chart with an events table on every leaf, prompts, stand-in rows) that validates strictly, builds, is proved by the static layers and runs once end to end. `example/` is a work folder passing `check.sh` (copy it out to run it: runs write `.home/` and `logs/` into it); children are shown by `packages/fsm.process/examples/processes/Newsletter/` with `NewsSection/`.

Work folder (default `./fsm-work`): `MAPPING.md` (source → chart, kept current), `processes/<Name>/` (children are siblings), `processes/cases.json` (rule cases, optional), `fixtures/` (fakes of outside systems), `paths/` (the generated `smoke.json` and one `real-*.json`), `RESULT.md`.

```sh
FSM="node <repo>/packages/fsm.process/scripts/cli.mjs"
$FSM validate --strict <work>/processes
<skill>/scripts/check.sh --mapping <work>       # the MAPPING.md and text lint alone (step 3)
<skill>/scripts/check.sh --static <work>        # validate, lint, routes, rules, data flow, proof per end; writes paths/smoke.json
<skill>/scripts/check.sh <work>                 # all of that, build, then the smoke run (and any path you kept)
<skill>/scripts/check.sh <work> claude real-<p> # one path with the real agent
$FSM inspect <run> --home <work>/.home/<path> --history   # a run that went wrong (run id in logs/check/<path>.txt)
```

**Tables only.** Every leaf is an events table in the chart (`reference/tables.md`); no `triggers/` or `handlers/` code. What a table cannot say is a departure, recorded (tables.md).

**Findings advise.** Only a validate error, a build failure, a file that does not parse and a missing output are certain. Every other line `check.sh` prints (a lint, a route or rule finding, a data-flow `UNSET`, a smoke run ending elsewhere) is evidence: fix the earliest wrong artefact, or, when the finding is wrong, contest it in `RESULT.md` ("Contested") with your reason and go on. Never loop on a finding you have judged wrong.

## Branches

Every session reads `reference/chart.md`, `tables.md`, `testing.md`. Having read the source, read before writing rows each file whose kind of stage it has:
- a **person** fills in, approves, chooses, is told something, cancels, or is whoever answered earlier → `reference/people.md`;
- **agent work** (write, analyse, classify, review, a skill it calls), or the source **is an agent skill** → `reference/agents.md`;
- **work per item**, **several things at once**, or a step reused by several processes → `reference/children.md`;
- an **outside system** (a repository, a tracker, email, a URL, files it refers to) → `reference/outside.md`;
- a **wait, deadline or timer**, or a reply from someone outside the run → `reference/waits.md`;
- **modes** or sub-commands, a rule applied **at any time**, a **cancel at any point**, a step **shared** by two branches, or a step skipped on what the caller did → `reference/shapes.md`.

## Engine rules every process needs

1. **Required outputs are checked when a leaf ends**: on a state's first visit each must change value (`declared outputs did not change`), on later visits only exist. A variable a rule `set`s counts as produced. `"required": false` marks an output some exit does not write (a form's answer: every form can be declined) and an input only a later visit has.
2. **Chart, `files[...]`, `shared[...]` and form paths never start with `/`**; only a stand-in row's `files` keys may.
3. **A table is evaluated after the visit's work** (forms answered, agent returned, children changed) and again on every change of what its rules read; the first rule that holds fires. A rule never reads the clock (`IMPURE`).
4. **`failed`, `childFailed`, `timedOut`** are failures *of* the run (agents.md, children.md, waits.md): no domain wording, no states beyond their route; a process with no agent, child or timeout routes none. A failure *in* the story (a declined request, a review asking for changes, a check's verdict) is its own event in the source's words.

## Assumptions and the owner

Decide what the source leaves open yourself, with the reading its purpose favours, and record each as an `Assumptions` row in `RESULT.md` (what the source says, what you chose, why). Ask the owner only when two readings lead to different routes and the source gives no hint: write the questions to `<work>/logs/owner-<n>.md` (one `## <id>` per question, the options and your default) and run `<skill>/scripts/ask-owner.sh <work> logs/owner-<n>.md`; it prints the answers (also in `logs/owner-<n>.json`), or `no owner` when none is reachable: then keep your default as an assumption. Follow each answer; list them in `RESULT.md`.

## Steps

1. **Map the source.** Read it whole once. `MAPPING.md` (shape: `example/MAPPING.md`) has one row per stage: the source's words (quoted), the state, its kind (a person's step, a decision, agent work, a composed file, a wait, per-item work, a parallel group); several demands of one stage are one state's checklist. Rows also for:
   - each sentence the chart moves or leaves out, with where and why (a sentence ordering a step's work is its order; what follows the end, or only the source's own runtime needs, is `out of scope` with its reason; a narrowing, one of several systems the source names supported, also in `RESULT.md`);
   - each item of a required-contents list, with what carries it to its writer;
   - each "done when", per kind of item, with the rule that checks it; each "otherwise"/"if not", with its route or why none;
   - each end, with what the source requires of it on every route in; each loop (an ask repeated until usable is one); each outside resource;
   - two sentences deciding one case differently: one row naming both and the order chosen (the more specific wins unless the source says otherwise), carried into prompt, stand-in rows and a `cases.json` case, listed in `RESULT.md`;
   - a `Cast` (columns role, states, sends): each **role** (a job, an agent, a service; alternatives for one act share a row, `clerk / deputy`), the one starting the run marked `starts the run` (its input start parameters, no fake), one the run waits for or an end hands to `out of run` (with that end); each state's participants: the role the source gives the act, else one named by its act, `(assumed)`, in `RESULT.md`. Split a role only where the source names separate actors. The chart names roles, never people.

   Done when every sentence asking for work, a decision or a wait has a row; rows the source does not name (a router, a join, an implied check) are `(engine)`, with the sentence they serve.
2. **Draw the chart** (chart.md, tables.md): states, transitions, cells, every leaf's table, forms, spawns, writes, tiers. Every state has an imperative `description` and an `outcome`: a fact a rule can check in a file or variable, holding every fact the source asks of what the state makes, never "X is known" or how the work went; a decision's names the value and threshold it reads. Outside resources are parameters; outside actions are agent work or outputs. Done when `$FSM validate --strict` reports only missing prompts or stand-ins (A3, and the E1 on `rounds` of an agent state without its prompt).
3. **Check the goals.** `Goals` in `MAPPING.md`: a bullet per fact of the root's and each composite's outcome, naming the child producing it and, for the root, each end it holds at, backticked (`` `expired` ``, engine ends too), and per action the source assigns ("findings become new issues"), naming state and role. Re-read every outcome and event: each outcome true on every route in (a fact some routes skip says "when …"); each event's one sender in the `Cast`: its **initiator** (in a review only the reviewer sends `approved`), or `(check)`, `(decision)`, `(handler)` (a `write` on entry), `(join)`, `(clock)` (`` `done` (`Close`) ``: in that state only). Done when every fact has a child, every child serves a fact, `check.sh --mapping <work>` prints `MAPPING.md: ok` (or each line it prints is fixed or contested), and the re-read changes nothing.
4. **Write prompts, stand-ins and fakes** (agents.md, outside.md): `prompts/<State>.md` per agent state, `scripted/standins.json` rows (one per input the stand-in must tell apart, including each send-back round), `lib/standins.ts` and `scripted/index.ts`, `fixtures/`. Done when `$FSM validate --strict` prints `valid:` with no warnings, and each fact of an agent state's outcome is asked by its prompt, produced by its stand-in rows and checked by its table.
5. **Prove it** (testing.md). Run `check.sh <work>`. Done when it prints `validate: ok; build: ok`, `routes: ok`, `cases: ok`, `dataflow: ok`, a proof line with every end proved, and `PASS` for every path; each other line it prints is fixed, or contested in `RESULT.md`. Read `logs/check/smoke.txt` once: what each form showed is what a person would see. Write no path files from scratch: the layers prove the routes and rules, and code generates the paths (the smoke path, one per end, loop and branch: testing.md); take a generated path over only to fix the generator's guess; a rule only a combination of inputs reaches gets a case in `processes/cases.json`.
   - **5b. Real agent** (agents.md, end; none: "none: no agent states" in `RESULT.md`). Done when `paths/real-<name>.json` (the smoke path, adapted) has passed its scripted dry run, then its real run ends as expected and its files meet the outcomes, or `RESULT.md` says where and why it went another way.
6. **Report** in `RESULT.md`: `logs/check/summary.txt`, each end and loop with how it is shown (testing.md, "What RESULT.md says about each end"), `logs/check/sequence.md` (the Mermaid diagram), `logs/check/summary-claude-<path>.txt`, the number of validate runs (step 2's counts as one) and of check runs, each outside resource and its fake, each assumption, owner answer, departure and contested finding.

When a step fails, fix the earliest wrong artefact (mapping, chart, prompt, stand-in) and rerun from there.
