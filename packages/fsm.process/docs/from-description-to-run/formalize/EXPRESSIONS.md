# A condition language for declarative event tables

The question: an agent state, a form, a decision or a join lists its events in the process
definition, each with a condition, and one fixed trigger fires the first event whose condition
holds. Which language should those conditions (and the assignments that go with them) be written
in, so that no trigger code has to be generated?

The probes ran on 2026-12-26 in `/tmp/claude-0/s/095379950585/scratchpad/cel-probe/`.
- Packages came from the npm registry. Download counts could not be fetched, because the sandbox
  blocks `api.npmjs.org`.
- The Datalog candidate is Statewalker's own `@statewalker/webrun-datalog` (0.0.0, not published,
  in `webrun-capabilities/packages/webrun-datalog`). It was bundled from its `src/` with esbuild
  and the clone was not changed.
- The outside Datalog packages were dropped. `datascript` is 458 KB of ClojureScript with EDN
  queries, and `@datalogui/datalog` and `datalog` have had no release since 2022.

## Comparison

| | `@marcbachmann/cel-js` | `@bufbuild/cel` | `@statewalker/webrun-datalog` | `json-logic-js` | `jsonata` |
|---|---|---|---|---|---|
| Language | CEL | CEL | Biscuit Datalog | JSON Logic | JSONata |
| Version, last release | 8.0.1, 2026-12-23 (90 releases) | 0.6.2, 2026-11-04 | 0.0.0, ours, unpublished | 2.0.5, 2024-07 | 2.3.3, 2026-12 |
| Dependencies | none | `@bufbuild/re2`, `cel-spec`, peer `@bufbuild/protobuf` | none | none | none |
| Minified / gzip | 85 KB / 25 KB | 284 KB / 70 KB (11 MB installed) | 24.5 KB / 7.7 KB | 5.5 KB / 1.8 KB | 94 KB / 30 KB |
| Node APIs | none (`Buffer` only if present) | none | none | none | none |
| Input | the JSON as it is (objects, lists) | the JSON as it is | facts only: scalars, arrays, sets; no objects, no non-integer numbers | JSON | JSON |
| Checked before running | yes: `env.check()` against declared schemas | not exported | parse only; a misspelled predicate or key gives an empty result | no | no |
| Custom functions | `registerFunction('sig(string): bool', fn)` | `celFunc(...)` | `$x.extern::f()` parses, but `Database` cannot register externs | `add_operation` | `registerFunction` |
| "all" over a list, counting | `all`, `exists`, `filter`, `size` | same | `.all`/`.any` closures on arrays and sets; no negation, no aggregation | `all`, `some` | `$count`; no `$every` |
| Assignments | expression result (`vars.tries + 1`) | same | none: a head cannot compute (`$n == $t + 1` fails, `UnknownVariable`) | expression | expression |
| Termination, limits | non-Turing-complete, plus parse limits | non-Turing-complete | `RunLimits`: facts, iterations, time | yes | no (recursion) |
| Errors for a send-back | message plus a caret under the column | message with `<input>:1:17` | parse: `unexpected term at offset 12: …`; run time: a bare kind (`InvalidType`), no location | silent `null` | silently `undefined`/`false` |
| How well LLMs write it | good (Kubernetes admission policies, GCP IAM; JS/C-like) | same | rare dialect: `$x`, `<-`, closures `$l.all($q -> …)` | verbose | fair; invents functions |

## Probe results

### `@marcbachmann/cel-js` 8.0.1

The variables were declared as `outputs`, `vars`, `params`, `files: map<string, string>`, `usual`
and `children: list<map>`. Each condition was type-checked, then run.

| Condition | CEL | webrun-datalog (facts made by a layer) |
|---|---|---|
| verdict in a list | as written | `output("verdict", $v), ["approve","revise"].contains($v)` |
| `size(findings) > 0 && all(quote != "")` | as written | the layer adds `output_size` and `output_list("findings_quote", [...])`, then `$n > 0, $q.all($x -> $x != "")` |
| `vars.amount > params.financeThreshold` | as written | `var("amount",$a), param("financeThreshold",$t), $a > $t` (integers only) |
| `vars.tries >= 3` | as written | `var("tries",$t), $t >= 3` |
| file contains "## Summary" | as written | `file("out/report.md",$t), $t.contains("## Summary")` |
| `outputs.state in usual[vars.from]` | as written | `output("state",$s), var("from",$f), usual($f,$s)`, a natural join |
| all children done | as written | needs the layer's `child_statuses({...})` set, then `$s == {"done"}` |
| a child failed | as written | `child($c, $st, "failed")` |
| quote in a file, ignoring case and spacing | **custom function** `containsLoose(a, b)` or `normalize()` | **cannot be written.** No case folding; `matches("(?i:…)")` is refused by Node 22's V8 and the error is swallowed as `false`; `extern::` functions cannot be registered |
| `parse(outputs.items)` | **custom function** `parse(string): dyn` | the layer must parse it into facts beforehand |
| counter `vars.tries + 1` | works once integers are `BigInt` (below) | not expressible |

**CEL.** The checker, run against a schema
(`registerVariable({ name: "outputs", schema: {...} })`), refused these at validate time:
- `outputs.verdct == "approve"`: `No such key: verdct`
- `outputs.verdict == 1`: `no such overload: string == int`
- an unknown variable

A syntax error also comes back with the caret line. `maxDepth: 5` refused a nested comprehension.

**One CEL gotcha.** A JSON number arrives as `double`, so `vars.tries + 1` fails
(`no such overload: dyn<double> + int`). The fix belongs at the boundary: fields the schema types
`integer` go in as `BigInt` and come out as `number`.

**`@bufbuild/cel`** ran the eight plain conditions as written. It has no public checker, and it is
three times the size, with protobuf.

**webrun-datalog, the results.** It answered the nine conditions it can express correctly. The
failures:
- `outptu(...)`, `output("verdct", …)` and a head variable bound by nothing (`ev($x) <- …`) all
  returned `[]`, with no error.
- `$t >= "3"` threw `ExecutionError` `InvalidType` with no location.
- `TooManyIterations` stopped a recursive rule at its limit.
- An object value threw `no Datalog term for this value`, and `12.5` threw `not a safe integer`.

**webrun-datalog, the cost of facts.** Every output must be flattened by a fixed encoding:
- `output(key, scalar)`, `output_item(list, i, key, value)`, `output_list(path, [values])`;
- `var`, `param`, `file(path, text)`, `child(id, status, end)`;
- the derived `output_size` and `child_statuses`.

The agent writing rules has to be taught that encoding. Because the engine has no negation, every
"all" and "none" condition needs either an array or set fact made by the layer or a closure over
one.

**Others.**
- **JSON Logic** cannot reach a key that holds `/` or `.` (`files.out/report.md` gave `null`).
- **JSONata** lacks the `$every` an agent writes, and a typo evaluates to `false`.
- **A home-made evaluator** would be 500–800 lines with no spec and no checker, and CEL already is
  that subset.

## Recommendation

**Use CEL, through `@marcbachmann/cel-js` 8.0.1**, as an engine dependency:
- MIT, zero dependencies, 85 KB minified / 25 KB gzip, plain ESM;
- no Node APIs, so it runs in browsers and workerd.

It is the only candidate that takes the JSON as it is and type-checks a condition against the
agent's declared output schema before running it. So `validate` refuses `outputs.verdct` with a
caret message the Chart stage can act on. Every example except two runs as written, and those two
need three small functions: `normalize`, `containsLoose` and `parse`. Assignments are CEL
expressions too. LLMs write CEL fluently.

**webrun-datalog is ours, smaller (7.7 KB gzip) and safely bounded**, but it fits relational
derivation better than conditions over one JSON document. For this use it lacks:
- objects (maps) and non-integer numbers as fact values;
- negation or aggregation, the price of a fixed "all"/"none" encoding;
- assignments;
- case-insensitive matching and registrable functions;
- any check of predicate or key names, so a typo is a silent "does not hold";
- locations in run-time errors.

If an outside dependency must be avoided, these are the steps.
- **In webrun-datalog** (general engine gaps):
  - an `externs` option on `Database` (the engine already has `World.externs`);
  - plain objects as map terms in `paramTerm`/`add`;
  - an error for a head variable that nothing binds;
  - expression positions in `ExecutionError`.
  - Decimals are a language question (Biscuit has none).
- **In fsm.process** (a thin layer, our conventions): the JSON-to-facts encoding, an
  "unknown predicate or key" check against the output schema, the `normalize`/`parse` externs,
  "first event that holds" ordering, and assignments computed outside Datalog.

Even then, rule text stays harder for an agent to write than CEL. Datalog stays the better tool for
policies over many facts (permissions, allowed-transition graphs), and could be offered later as a
second `when` dialect.

### The engine change

1. **Chart schema** (`src/definitions/chart.ts`, `types.ts`):
   - A state may carry `events: [{ event, when, message?, set?: { <var>: <cel> } }]` in order,
     plus `rounds` for agent states.
   - `when` is CEL over `outputs`, `vars`, `params`, `forms`, `children` and `files`.
   - Maps such as `usual` are `params` or constants.
   - `normalizeChart` checks the shape. A state with `events` needs no `triggers/<State>` export,
     and P1 in `validate.ts` accepts either.
2. **Validation** (`src/definitions/validate.ts`):
   - One `Environment` per state, built from the output JSON Schema (`integer` to `int`, `number`
     to `double`, arrays to `list<…>`, objects to schemas), the variables, the parameters, the
     forms and `children: list<map>`.
   - The engine's functions are registered there.
   - `check()` runs on every `when` (it must be `bool`) and every `set` (it must match the
     variable's type), and its problems carry the event's path.
   - The `watch` keys are derived from the expressions: a constant `files["…"]` becomes a `file:`
     key, and `children` becomes `children:<state>`.
3. **Evaluation** (`src/core/triggers.ts`):
   - A new `LoadedTrigger` kind `"table"`, made from the chart.
   - It builds the context from the `TriggerSnapshot` (integers as `BigInt`), caches the parsed
     expressions, and returns the first event that holds, with the `set` results converted back.
   - When none holds, it returns a send-back carrying the failed rule's `message` and the round
     count, or the exhaustion event once `rounds` is spent.
   - A run-time CEL error counts as "does not hold", and its text goes into the send-back.
4. **Isolates.** Table triggers run in the host engine, which reads `TriggerData`, so the library
   never has to enter `triggerRuntimeSource()`. If they must run in a Worker Loader isolate, the
   import-free bundle ships as source beside the evaluator.
