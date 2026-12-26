# LOG

| time | what | command | result |
| --- | --- | --- | --- |
| 16:27:59 | start; read the skill, the source, the references | `cat` | source is 5 steps, 2 ends; read chart, code, testing, people, agents, tables, children, shapes, data-scopes |
| 16:28:20 | read the tables, hierarchy and scopes documentation, the layer scripts' headers | `sed`, `head` | rules, `set`, `spawn`, `write`, `rounds` known |
| 16:29:52 | map the source (step 1), read the engine's sources for the item binding and `normalize` | `grep` | no question for the owner: nothing open changes the chart |
| 16:31:51 | write both charts, manifests, prompts, `fixtures/smoke-params.json` (steps 2 and 4) | `node .scratch/gen.mjs` | 2 processes |
| 16:32:09 | stand-in rows; validate 1 | `$FSM validate --strict processes` | errors: P6 (import without `.ts`), H1 (`format: multiline`) and the E1 lines it caused; warnings A2 (3 variables a rule sets, declared as agent outputs) |
| 16:32:16 | fix them; validate 2 | same | `valid:` |
| 16:32:21 | layers 1 | `check.sh --routes --cases .` | routes ok; 3 findings: 2 NO CASE, 1 GAP (`WriteSections`, a child ending `failed`) |
| 16:32:47 | widen the `WriteSections` failure rule, write `processes/cases.json` (50 cases); validate 3, layers 2 | same, with `--paths-needed` | `valid:`; 1 finding: `wait` must be `WAIT` |
| 16:33:00 | layers 3; two trial runs in a scratch copy | `check.sh .scratch/try` | ok; both runs `approved`, the shared texts, notes and appendix as intended |
| 16:33:42 | write MAPPING.md; the forms no longer repeat the requester's own words; validate 4, layers 4; both trial runs again | `check.sh --mapping .` and the above | `MAPPING.md: ok`, `valid:`, ok, both runs `approved` |
| 16:34:10 | the shell's smoke generator tried in a scratch copy; validate 5, layers 5, mapping lint; write RESULT.md | `smoke.mjs`, `check.sh` | layers ok; the smoke path FAILS its route check, its run ends `approved` |
| 16:34:26 | diagnose the smoke path | `trace.mjs` | the generated route is at fault (RESULT.md, "Known failure") |
| 16:34:46 | regenerate RESULT.md with that finding, end the turn | | done |

FRICTION: the smoke generator writes nested states as `Composite/State` and can take a route through an agent's `revise`; `trace.mjs` refuses the first and the stand-ins do not take the second. I kept the composite and reported it.

FRICTION: `testing.md` says a hand case expects `"wait"`; `cases.mjs` accepts only `"WAIT"`. I used `WAIT`.

FRICTION: `tables.md` does not say that a variable an agent state's rule `set`s must stay undeclared there (A2), while `chart.md` asks for every write to be declared. I declared `notes` in the root's `cells` and left `fixRounds` and `reviewed` undeclared.

FRICTION: `tables.md` shows `export const Draft = play("Draft");` without its import, which must name `../lib/standins.ts` with the extension.

FRICTION: `code.md` clears a reviewer's outputs by assigning `undefined`, which a table cannot do. A silent reviewer is caught because `event` still holds the writer's claim, which no rule of `Review` takes.

FRICTION: how the shell answers the forms is not said, so I read `smoke.mjs` to write a stand-in row for a one-question brief.

Totals: validate by hand 5; layers on the work folder 5; mapping lint 3; trial checks in scratch copies 5; wall time from 16:27:59 to 16:34:46.
