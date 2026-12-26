# Log

| time | what | command | result |
| --- | --- | --- | --- |
| 21:55:06 | read the skill, its references and the source | | map drawn; no question for the owner |
| 22:01:56 | chart and tables drafted from `.scratch/chart.mjs` | `$FSM validate --strict` | E1 on `labels`, D1, D2, D5 |
| ~22:02 | item facts put in one cell, `labels` typed as a map | `$FSM validate --strict` | A2, D2 left |
| 22:02:40 | variables a table sets undeclared on agent states, files declared in `Evaluate` | `$FSM validate --strict` | valid |
| 22:03:23 | 10 prompts | | written |
| ~22:04 | fixtures: fake `gh`, repository, guides | `gh` by hand in a copy | works |
| 22:05:06 | stand-ins; first static check | `check.sh --static` | 12 errors, all from the `labels` rule having no case, and one unguarded `outcome` |
| ~22:06 | `processes/cases.json`, a guard in `ConfirmUnusual` | `check.sh --static`, 4 runs | ok, 5 warnings; two runs failed on cases written with the wrong keys |
| ~22:06 | generated paths, in a scratch copy | `check.sh --static --paths` | 25 pass, 45 not generated, 4 min 28 s |
| 22:08:19 | 9 trial paths, in a scratch copy | `check.sh` | 9 pass |
| ~22:09 | `AnswerRound` shows the verification report; MAPPING.md | `check.sh --mapping` | ok |
| 22:09:34 | static; trial paths and dry run of `real-snooze`, in a scratch copy | `check.sh --static`, `check.sh` | ok; 9 pass, the dry run fails on the tracker's log only |
| ~22:11 | the path generator timed for 85 s, in a scratch copy | a copy of `static.mjs --paths` with a timer | 1 to 27 s per target it cannot solve |
| 22:11:47 | trial paths extended to what was not generated | `check.sh --static`, `check.sh` | ok; 10 pass |
| 22:12:26 | RESULT.md | `$FSM sequence`, `check.sh --static`, `check.sh --mapping` | ok |
| 22:23:36 | turn 2: the review's C6 checked against `core/instance.ts` | | right: `revise` is not exempt |
| ~22:24 | outputs the rules send back for made optional, presence tested first; path names out of MAPPING.md | `check.sh --static` | ok, the same 5 warnings |
| 22:24:48 | path `forgotten-outputs`; static; every path, in a scratch copy | `check.sh --static`, `check.sh`, `check.sh --mapping` | ok; 43 pass |
| 22:36:47 | turn 3: the review's C4: composites `ShowAttention` and `IdentifyItem`; MAPPING.md | `check.sh --static`, `check.sh --mapping` | ok, 31 states, the same 5 warnings |
| 22:37:27 | every path, in a scratch copy; the sequence printed again | `check.sh`, `$FSM sequence` | 43 pass, 30 s |
| ~22:38 | RESULT.md | `check.sh --static`, `check.sh --mapping` | ok |

FRICTION: the harness moved the shell's working directory from the work folder to the skill's; every command names the work folder by its absolute path.
FRICTION: the repository holds earlier eval runs of this same source (`evals/runs/*/s3-triage-skill`); not opened, so the design comes from the source and the skill alone.
FRICTION: agents.md says files an agent skill writes into the user's project are outputs at the same relative paths, outside.md that a repository is a parameter agents act on. `GLOSSARY.md`, `docs/adr/` and `.out-of-scope/` are read in the repository by later steps, so the agents write them there and report them.
FRICTION: tables.md says a variable a rule sets is an output, but on an agent state A2 refuses it: left undeclared there.
FRICTION: testing.md does not say that a case in `cases.json` gives parameters and an agent's outputs under `vars`; `params` and `outputs` keys are ignored without a word and the case fails.
FRICTION: the rule layer did not take `labels` from `fixtures/smoke-params.json`, so `CheckSetup` `configured` was `NO CASE` until `cases.json` had one.
FRICTION: the path generator does not follow a route decided by a variable set several steps before (`mode`); the ends and loops it left have trial paths.
FRICTION: the `--paths` run took longer than the shell tool's two minutes; it went on in the background.

FRICTION: tables.md says a first visit must change each required output, not that this holds for the visit a `revise` ends: a rule's send-back for a missing output needs that output `"required": false`. Its first example (`proposal.md`, `amount`) declares them required.

Totals: 3 validate runs by hand; 18 check runs (12 static, 1 static with generated paths, 5 of paths) beside the mapping lint; about 18 minutes, then 3 in turn 2 and 2 in turn 3.
