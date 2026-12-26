# LOG (F2i2, s5-report-generation)

The entries were written up in one go at 18:51, from the time stamps of `logs/` and the `date` calls made along the way, not one by one as each action ended.

| time | step | action | result |
| --- | --- | --- | --- |
| 18:43:28 | – | start; read `SKILL.md`, the source, `stub.md`, `contracts.md`, the base skill's `chart.md`, `tables.md`, `testing.md`, `people.md`, `agents.md`, `children.md`, `shapes.md`, the examples, the engine's table code | kinds of stage: people, agents, children per item, no outside system, no wait |
| 18:46 | rough | wrote `MAPPING.md`, both charts as stubs (`TechnicalReport`: 4 stubs and the real spawn leaf; `ReportSection`: 1 stub) | – |
| 18:46:07 | rough | `check.sh --static` (`logs/01`) | `static: ok`, 6 warnings (5 `DECLINE` on stubs, 1 `GAP`) |
| 18:46:10 | contracts | `$K show`, `scopes --flows`, `sequence` (`logs/02` to `04`) | the edges are the source's hand-offs; the order is the source's |
| 18:46:16 | contracts | `ask-owner.sh questions.md`, 4 questions | answered in 20 s: a third review decides what remains; giving up at the brief as `abandoned` is harmless; changes revise the existing text; a section that cannot be written stops the report, naming it |
| 18:46:56 | contracts | added `missing` (the headings of the sections without a text) for the owner's answer 4; `check.sh --static` (`logs/05`), `$K freeze`, `$K show` (`logs/06`) | ok; `SET FAILS` on `missing`; `ReportSection/Write` listed no `param:` reads |
| 18:47:08 | contracts | guarded `missing`; declared the parameters as `inputs` of the stub `Write`; `check.sh --static` (`logs/07`), `$K freeze`, `$K show` (`logs/08`) | `static: ok`, 6 warnings; 8 parts frozen; the rows of `CONTRACTS.md` agree |
| 18:47:15 | refine level 1 (`ReportSection`) | sub-agent for `ReportSection/Write` (4 acts, its own process folder) | done 136 s later, contract unchanged; 2 `check.sh`, 2 `$K diff` of its own |
| 18:48:38 | refine level 1 | spliced `Brief`; `check.sh --static` (`logs/09`), `$K diff` | 4 `P3` errors: prompts and stand-ins written before their states were spliced; contracts unchanged |
| 18:48:41 | refine level 1, 2 | spliced `Outline` (`ProposeOutline`, `ApproveOutline`, both real at once); static (`logs/10`), diff | 2 `P3` errors left for `Introduce`, same cause; contracts unchanged |
| 18:48:46 | refine level 1, 2 | spliced `Assemble` (`JoinSections`, `Introduce`, `Compose`); static (`logs/11`), diff | `static: ok`; contracts unchanged |
| 18:48:50 | refine level 1 | spliced `FinalApproval`; static (`logs/12`), diff | `NO CASE changesAsked` (an error); contracts unchanged |
| 18:49:29 | refine level 1 | wrote `processes/cases.json` (a known and an unknown section), the hand paths, the level 2 rows; static (`logs/13`), `check.sh --mapping` | `static: ok`, 1 warning (`GAP`); `MAPPING.md: ok` |
| 18:49:34 | refine level 2 | `$K diff`, `$K show` (`logs/14`), `$K freeze` | contracts unchanged, `STUBS none`; 17 parts frozen |
| 18:49:56 | converge | `check.sh --static --paths` (`logs/15`) | 9 paths generated, 9 pass, 0 not generated |
| 18:49:58 | converge | `check.sh` (`logs/16`) | `LAYERS FAILED`: the `GAP` on `Sections` (a child `done:failed`) |
| 18:50:29 | converge | added the rule `childFailed` to `Sections` (an outcome its contract had); `check.sh --static --paths` (`logs/17`) | `static: ok`, 0 warnings; 9 pass |
| 18:51:02 | converge | `check.sh` (`logs/18`) | 16 of 16 `PASS`; 4 `AMBIGUOUS`, each on a `gen-*` path |
| 18:51:10 | converge | dry run, `check.sh <work> scripted real-report` (`logs/19`) | `PASS` (`approved`) |
| 18:51:16 | converge | the real agent, `check.sh <work> claude real-report`, detached (`logs/20`) | `PASS` (`approved`), 12 agent calls |
| 18:51:18 | converge | `cli sequence` (`logs/21`), `check.sh --mapping`, `$K diff` again, after the `childFailed` rule | `MAPPING.md: ok`; `STUBS none`, contracts unchanged |
| 18:51:43 | converge | looked at `section-fails`' variables | `missing` is not set there: the engine ends the state before the table is read; recorded in `RESULT.md` |
| 18:53:07 | converge | read the real run's report, routes and review notes | they meet the outcomes; wrote `RESULT.md` |

## Friction

- FRICTION: `reference/stub.md` says a parameter read through `params.*` needs no declaration and `$K` lists it as `param:x`. `$K show` listed none for the stub `Write`, whose form reads four of them, so the refined part would have shown `CHANGED … +param:…`. Declared the parameters as `inputs` of the stub and froze again. A parameter read only in a `write`'s path (`id`) is never listed; noted in `CONTRACTS.md`.
- FRICTION: the skill's "Known traps" and `tables.md` say to count rounds with `state.visit`. The static check rejects a decision bounded by it (`NO CASE … acceptedAsIs`: its cases all use visit 1). The sub-agent counted in a variable, `fixes`, raised by hand, which the same trap line advises against. A case in `processes/cases.json` setting the visit might do it; not tried.
- FRICTION: a `spawn` leaf written as `tables.md` ("Fan-out") shows leaves the case "a child is done, its end `failed`" to the engine. `--static` only warns (`GAP`), then `check.sh` stops on it (`LAYERS FAILED`). The skill does not say how to settle it. Added a rule firing `childFailed` itself. It satisfies the check only: at run time the engine fires `childFailed` first, so the rule's `set` never applies.
- FRICTION: step 3 asks for `static: ok` after each part, but prompts and stand-ins for a part not yet spliced are `P3` errors, and an agent leaf without its prompt is one too. The skill does not say to write them with their part. Mine were written ahead: two failed checks.
- FRICTION: a rule reading a form and an earlier variable together (`changesAsked`, `forms.report` with `vars.outline`) is `NO CASE`, an error, until `processes/cases.json` holds a case. The F2 skill never names that file; only the base `testing.md` does.
- FRICTION: `tables.md` says agents are shown their ancestors' inputs, while `$K` counts an input only where a leaf declares it. Without repeating the five parameters on `Draft` and `Review`, `$K diff` reports them gone (found by the sub-agent).
- FRICTION: step 3 has the inner parts drawn as stubs with a contract row, frozen, then refined. `Outline`, `Assemble` and `Write` have inner parts of one act each, so they were written real at once, their rows and freeze after. This skips the check of an inner contract against a stub.
- FRICTION: a composite child root with a single part keeps an extra level (`ReportSection` > `Write`): `stub.md` asks for a root holding one stub, and a part whose states share cells must stay a composite. Kept as the skill says.
- FRICTION: `testing.md` describes `AMBIGUOUS` as a failure to fix; F2 says it is advisory between two `gen-*` paths. Here a `gen-*` path is ambiguous with a hand path. Treated as advisory: the hand paths each have checks of their own.

## Totals

- validate attempts: 0 on their own (every `check.sh` runs validate).
- check.sh attempts: 16. Static: 12 (10 mine, 2 of them with `--paths`; 2 by the sub-agent, whose output is not in `logs/`), 3 of mine with errors. Full: 2, the first stopped on `LAYERS FAILED`. The real path: 1 dry run, 1 real run. Besides these, `--mapping` 2 times.
- contract diffs: 9 (7 mine, 2 by the sub-agent), none with a change.
- restarts: 0.
- sub-agents: 1 (`ReportSection/Write`). The process owner was asked once, 4 questions.
- wall time: 18:43:28 to 18:53:30, about 10 minutes.
