# Can a formalizer stop generating code?

**Question.** Can the process code of a `@statewalker/fsm.process` library (`triggers/`,
`handlers/`, `scripted/`, `lib/`) be replaced by one fixed runtime, the same in every library, plus
generated data, so that a formalizer writes only JSON?

**Answer.** About four fifths of it, yes. Half the corpus is plain table entries. Another 28% fits
a table too, but only if its conditions are written as expressions in a small language with a few
built-in functions. The remaining 21% is real domain logic, such as ordering rules over a list of
tickets or a review rubric. That logic needs either a named custom check (a small escape hatch) or
an expression language strong enough to amount to programming. Stand-ins can become data in every
library except the two that simulate a whole outside world. Today's engine can already run such a
runtime: the probe below built and ran one. A native engine feature would also bring back the
static checks and remove the last generated stub files.

## The corpus and how it was counted

The corpus has 31 processes in 12 libraries: the eight i17 scenarios, fz1/s3, fz3/s1, the skill's
`example/` and the engine's `examples/`. Every top-level declaration in `triggers/`, `handlers/`,
`lib/` and `scripted/` was split out and counted in non-blank, non-comment lines. Imports and type
aliases (427 lines) are left out. That leaves 3547 lines of trigger, handler and lib code and 1330
lines of stand-in code. The scripted split is in `scratchpad/decl-probe/classify.py`, and the
overrides it applies are listed by hand.

Each block got one of three verdicts:

- **T**: a table entry, with at most a comparison or a membership test.
- **X**: a table entry whose condition or assignment is an expression, using quantifiers over a
  list and the built-ins below.
- **C**: custom. A table could only hold it as a program written in the expression language.

## 1. Patterns

| Pattern | Lines | Blocks | Verdict | Table entry |
|---|---:|---:|---|---|
| Form answer → event: declined, a decision enum, a blank field re-asked with a note, answer fields assigned | 581 | 72 | T (some X) | `form`, `declined`, `rules: [{when, event, assign, note}]` |
| Form opened with a computed message, default or display (handlers) | 400 | 83 | T | `asks.<id>: {message: template, default: expr, display}` |
| Condition over variables (threshold, route, `Outcome` switch) | 239 | 53 | T | `rules: [{when, event, assign}]`, the first match wins |
| Agent output: value checks (enums, blank, SHA regex, `exists` over a list) plus a bounded send-back | 395 | 29 | X | `events.<e>.require: [{expr, say}]`; `assign` |
| Agent output: document structure (headings, `Key: value` lines, sections, a quote against a file) | 389 | 28 | X | the same, with document built-ins |
| Agent output: cross-field domain rules (ticket graph, lane order, judge rubric, round bookkeeping, applied-outcome audit) | 470 | 18 | **C** | `check: "<name>"` |
| Fan-out: one spawn per item, skipping those already done, key per round | 139 | 9 | T/X | `spawn: {forEach, skipIf, key, process, parameters}` |
| Join over `job:*` / `var:pending` | 48 | 7 | T | `join: "pending"` (built-in) |
| Join over a shared folder (`AwaitLower`) | 17 | 1 | X | `when: all(waitFor, r, exists(...))` |
| Publish a child's result to shared data (`put`) | 72 | 15 | T | `publish: {path: template, content: expr}` |
| Write a result file from a template | 22 | 3 | T | `write: {path, template}` |
| Gather and compose from shared data or variables (a report, one file per ticket) | 108 | 7 | X | `write` with a loop template (`each`) |
| Gather with merging or computation (`Followup.Gather` by round, `Lane.Record`, the examples' link checks) | 83 | 4 | **C** | `check`/`compute: "<name>"` |
| Form answer with domain logic (`Report.Final` maps section names, `BranchAsk`, `AnswerOverrideQuestions`) | 73 | 3 | **C** | `check: "<name>"` |
| Timers: `enteredAt + window`, `d.reached` | in forms | – | T | `deadline: expr` → `event` |
| Timers on a working-day calendar | 55 | 7 | X | built-in `workingDays(t, n, dayMs)` |
| Allowed transitions (`unusual`) | 13 | 1 | X | data: `allowed: {from: [to]}`, `in` |
| Bounded send-back helpers (`bounded`, `checked`, `sendBack`, `reread`) | 42 | 7 | T | `counter`, `bound`, `onFail` (built-in) |
| Normalising (`word`, `norm`, `parse`, `list`, `bool`, `flag`, `time`) | 91 | 47 | T | built-in coercions on read |
| Document helpers (`hasHeading`, `section`, `lineValue`, `bullets`) | 33 | 7 | X | built-ins |
| Constants (enums, limits) | 96 | 80 | T | they become table values |
| Pass-through (`state:visit` → event) and done-when-written | 49 | 38 | T | `always: event`, `when: exists(file)` |
| Domain libraries of the engine's examples (`readToc`, `checkLinks`, `slug`) | 131 | 11 | **C** | named checks |

**Totals:** T 1780 lines (50%), X 1010 (28%), C 757 (21%).

## 2. The residue (C)

| Library | C lines | Of its code | Examples |
|---|---:|---:|---|
| fz1/s3 Triage | 282 | 35% | `listProblems` (buckets oldest first, counts match items, PRs tagged and external), `RecordRound` and `AskRound` (earlier rounds unchanged, answers in the maintainer's words), `AssessOverride` (expected question set from four conditions), `ApplyOutcome` (47 lines: tracker record against direction, item and files) |
| i17/s7 Followup+Lane | 208 | 43% | `Judge` (55 lines: rubric over findings → decision), `Collect`/`orderProblems` (bugs before features, dependencies first), `Lane.Record` (result document composed from four lists) |
| engine/examples | 159 | 32% | DocSite's link checker, table-of-contents parser |
| i17/s6 ToTickets | 82 | 47% | `ticketProblems` (expand/migrate/contract blocking graph), `PublishIssues` (issue numbers ascending per ticket) |
| i17/s5 Report | 26 | 10% | `Final` (resolve section names by number or heading) |
| the other 7 libraries | 0 | 0% | |

So 5 of the 12 libraries have residue and 7 have none. The residue is always the same thing: an
invariant of the domain that relates several collections, often across files. A language with
quantifiers (`all`, `exists`, `map`, `filter`) can express most of it line by line, but then it
is a program in another syntax. Two kinds would not fit even then:

- computed structures that are built up (`Lane.Record`, merging `Followup.Gather` by round);
- order and graph checks over positions in a list.

## 3. Stand-ins as data

Most stand-ins do one of three things:

- look up a row keyed by an input (`welcome.json` by name, `CASES` by regex on the alert);
- write fixed files and outputs;
- slip once, returning a broken output on the first visit and a fixed one after a `Check:` reason.

All three can be data:

```json
{ "Diagnose": [
  { "when": "inputs.alert.matches('(?i)latency .*search')", "attempt": 1,
    "files": { "/diagnosis.md": "# Diagnosis\n...\n" }, "outputs": { "event": "diagnosed", "severity": "SEV2" } },
  { "when": "inputs.alert.matches('(?i)latency .*search')",
    "files": { "/diagnosis.md": "...Severity: SEV2\n" }, "outputs": { "event": "diagnosed", "severity": "SEV2" } } ] }
```

Here `attempt` is the visit number, and the fixed runtime matches the first row that applies. The
engine already replays recorded calls by (instance, state, visit, call) with their outputs and files
(`RecordedCall` in `core/agent-states.ts`), so a recorded run is a stand-in table too. The probe's
stand-in is generic code over `scripted/data.json`.

What breaks:

- **Generated content.** Postmortem builds its text from the diagnosis file and the inputs. That
  needs templates in the data (`{{inputs.mitigation}}`, a section read from a file), or rows that
  copy the text out.
- **Simulated worlds.** fz1's stand-ins (483 lines over `world.json` and `judgments.json`) and the
  examples' DocSite compute answers from a fake tracker and repository. As data they become one row
  per path and visit, with the text written out. That is many more rows, and they are brittle once
  a prompt or an input changes, though they fail loudly with no row found.
- **Timing and tools.** A slow agent (`slowMs`) and `ask` tool calls need fields of their own
  (`delayMs`, `tools: [{name, input, then}]`).

## 4. Engine findings

These were tried in `scratchpad/decl-probe/lib1` (`validate`, `build`, `run` with an answer file,
two paths).

1. **A JSON file of the process can be imported.** The bundler loads `.json` with esbuild's json
   loader. `lib/table.json`, imported by `lib/runtime.ts`, which `triggers/` imports, built and ran,
   as `scripted/*.json` already does in the corpus. The chart cannot be imported:
   `import "../process.fsm.json"` fails `B4 ... is not a file of the process`, because only the
   code folders are bundled. So today the table must be a file of its own, beside a chart it
   partly repeats (events, asks).
2. **One trigger can serve several states.** `const echo = observe({watch: ["state:key"]}, …)`
   exported as `Echo` and `Echo2` recorded `seenKey: "Echo"` and `"Echo2"`. A factory
   `rule("Ask")` closing over module data also works. `state:key`, `state:visit` and
   `state:enteredAt` are always readable.
3. **A trigger cannot see the chart.** Its view holds only declared data keys. It cannot read a
   state's declared events or outputs, so the runtime needs the table. An agent's result
   `outputs` become variables, so an output variable named `event` works: the probe's agent
   returned `event: "written"`, the generic trigger checked the table's `require`, and the `dogs`
   path went `revise` → `revise` → `checkFailed` with the table's reason. The engine also checks
   that the outputs changed during the visit, so a stale `event` from an earlier visit does not
   fire.
4. **Static checks are lost.** P2 and P10 (`definitions/sources.ts`) read the literal events a
   trigger returns. A trigger built by an imported helper is "not complete", so P2 silently passes
   and P10 is skipped. A table therefore needs a new validator rule of its own: table events must
   be chart events, every leaf event must be produced, and watches must cover the keys the
   expressions reference. A quirk: an export's range runs to the next `export`, so a non-exported
   trigger written after `export const X = rule(…)` is attributed to `X`.
5. **What a native feature would change.**
   - The chart: `ChartEvent` already has a prose `condition`. Add `when` / `require` / `assign` /
     `say` as expressions, and a `schema` on `VariableSpec`.
   - `agents/prompt.ts` `outputSchema`: add `event` as an enum of the state's events, and
     per-event `facts`, so the agent's structured output carries its event.
   - The loader: a leaf with rules and no trigger export gets the built-in trigger, its watch
     derived from the expressions' references. Handlers would get a built-in (forms, spawns,
     writes) in the same way.
   - The validator: P2/P10 over the rules.
   - Isolates: `triggerRuntimeSource` ships the evaluator under the self-containment rules (no
     imports, ES2018 floor). An expression library would have to be inlined there, or the rules
     evaluated host-side, outside the isolate.

## 5. Conclusion and design

Code generation cannot be eliminated completely without moving the residue into a heavy
expression language. The minimal escape hatch is one optional, hand-written
`lib/checks.ts`, which exports named pure functions `(view, args) => problems[]` or
`→ {assign}`. Rules reference them as `check: "ticketOrder"`. Seven of the twelve libraries need
none, and the other five need 26 to 282 lines.

**File layout (today's engine; nothing here is generated per library except data):**

```
<Name>/process.fsm.json    the chart (unchanged)
<Name>/lib/rules.json      the table: one entry per leaf
<Name>/lib/runtime.ts      the fixed runtime, byte-identical in every library (hash-checked)
<Name>/lib/checks.ts       optional named checks: the escape hatch
<Name>/triggers/index.ts   `export const <Leaf> = rule("<Leaf>")` per leaf: a list, written by a script
<Name>/handlers/main/index.ts  `export const <State> = act("<State>")`, the same
<Name>/scripted/standins.json + scripted/index.ts (fixed)
```

With the native feature, the two index files and `runtime.ts` disappear, and the rules move into
the chart.

**The table schema.** Conditions and assignments are *expressions in &lt;language&gt;*: the runtime
calls a pluggable `evaluate(expr, env)`. CEL and Datalog are being evaluated separately. The
environment holds:

- `var`, `file`, `shared`, `form`, `job` (the watched keys);
- `answer` (the form's value);
- `state` (`key`, `visit`, `enteredAt`);
- `now`;
- `item` (inside `forEach`).

```json
{
  "Diagnose": { "agent": true, "counter": "tries", "bound": 3, "onFail": "checkFailed", "revise": "revise",
    "events": { "diagnosed": {
      "require": [
        { "expr": "hasSection(file['/diagnosis.md'], 'Probable cause')", "say": "diagnosis.md has no section ## Probable cause" },
        { "expr": "lineValue(file['/diagnosis.md'], 'Severity') in ['SEV1','SEV2','SEV3']", "say": "needs a line Severity: SEV1|SEV2|SEV3" },
        { "expr": "upper(var.severity) == lineValue(file['/diagnosis.md'], 'Severity')", "say": "severity must equal the Severity line" } ],
      "assign": { "sev": "upper(var.severity)" } } } },

  "ManagerReview": { "form": "review", "declined": { "event": "rejected", "assign": { "status": "'declined'" } },
    "rules": [
      { "when": "answer.decision == 'sendBack'", "event": "sendBack", "reason": "trim(answer.question) != '' ? trim(answer.question) : 'Say what to change.'" },
      { "when": "answer.decision == 'approve'", "event": "approve", "assign": { "managerDecision": "'approve'" } },
      { "event": "rejected", "assign": { "managerDecision": "'reject'", "status": "'managerRejected'" } } ],
    "open": { "message": "'Approve, reject, or send back: ' + var.request.item + ' for ' + string(var.request.amountEur) + ' EUR'" } },

  "Amount": { "rules": [ { "when": "double(var.request.amountEur) > 1000.0", "event": "above" }, { "event": "atMost" } ] },

  "Sections": { "spawn": { "forEach": "var.outlinePlan.sections", "skipIf": "exists(shared['sections/' + string(item.question) + '.md']) && !(item.question in var.redo)",
      "key": "'section-' + string(item.question) + '-r' + string(state.visit)", "process": "Section",
      "parameters": { "index": "item.question", "heading": "item.heading", "bullets": "item.bullets" } },
    "join": "pending", "event": "written" },

  "Compose": { "write": { "path": "'report.md'",
      "template": "# {{var.outlinePlan.title}}\n\n## Introduction\n\n{{trim(file['/introduction.md'])}}\n\n{{file['/body.md']}}" },
    "always": "composed" },

  "Draft": { "agent": true, "events": { "drafted": { "check": "ticketOrder" } } }
}
```

**What the corpus asks of the language.** These are examples to try in CEL; each is taken from the
corpus.

| Need | Example | Source |
|---|---|---|
| Comparison, membership | `answer.decision == 'approve'`; `lower(var.mode) in ['attention','ready','triage','override','unmatched']` | s1, s3 Interpret |
| Blank and trim | `trim(answer.item) == ''` | s1 Request |
| Arithmetic, threshold | `double(var.request.amountEur) > 1000.0`; `var.rounds >= 2` | s1, s5 Review |
| Counter | `var.tries + 1 >= 3` (built in as `bound`) | every agent state |
| Regex | `var.base.matches('^[0-9a-f]{40}$')`; `var.slug.matches('^[a-z0-9]+(-[a-z0-9]+)*$')` | s4 Pin, s6 |
| Contains | `file['/blurb.md'].contains('Level: ' + var.level)` | skill Talk |
| Conditional value | `trim(answer.comments) != '' ? trim(answer.comments) : 'Say what to change.'` | s5 |
| Optional access | `has(var.request.buddy) && trim(var.request.buddy) != ''` | s8 Buddy |
| Quantifiers | `var.pending.all(k, job[k].status == 'done' && job[k].outcome.status != 'failed')`; `var.checked.exists(c, c.path == 'CONTRIBUTING.md' && c.exists)` | joins, s4 FindStandards |
| Quantifier with capture | `lines(file['/findings.md']).all(l, flat(spec).contains(flat(capture(l, '^- (?:missing\|unasked\|wrong): "([^"]+)"'))))` | s4 SpecReview |
| Map and filter | `var.findings.filter(f, lower(f.severity) == 'critical').map(f, f.id)` | s7 Judge |
| Lookup in data | `var.target in allowed[var.currentState]` | s3 `unusual` |
| Time | `now >= state.enteredAt + var.ackWindowMs`; `now >= workingDays(var.startAt, -5, var.workingDayMs)` | s2, s8 |
| JSON-in-string | `parse(var.tickets)` (agents return arrays as strings) | s6, s7 |
| Document built-ins | `hasSection(t, h)`, `section(t, h)`, `lineValue(t, label)`, `bullets(t)`, `headings(t)` | s3, s6, fz1 |
| Assignment of a structure | `{'item': trim(answer.item), 'reason': trim(answer.reason), 'amountEur': double(answer.amountEur)}` | s1 |
| Templates | `{{…}}` with `each` over a list | s5 Join, s6 PublishLocal |

The smallest language that covers T and X has the following, each with three-valued "missing"
semantics:

- literals, paths, `== != < <= > >=`, `in`, `&& || !`, `?:`, `+ - * /`;
- `has`, `size`, `all`, `exists`, `map`, `filter`;
- `matches`, `contains`, `startsWith`, `trim`, `lower`, `upper`, `int`, `double`, `string`,
  `parse`;
- the document built-ins and `workingDays`.

Assignments are a map from a variable to an expression, plus a `say` template for reasons.

**Stand-ins** are `scripted/standins.json`: rows per state with `when` (an expression over
`inputs`, and `reason`), `attempt`, `files` (templates), `outputs` (including `event`), `delayMs`
and `tools`. A fixed `scripted/index.ts` plays them, and a recorded run converts into the same
rows. Libraries that simulate a world keep a coded stand-in or ship recorded rows.
