# LOG

| time | what | command | result |
| --- | --- | --- | --- |
| 16:35:45 | start: skill, references, engine docs, examples and source read | cat | expectations.md beside the source left unread (it looks like the evaluation's answers) |
| 16:38:11 | read how the shell makes its smoke path | sed bin/smoke.mjs | smoke-params.json is { params, expect }; the root's first covering route to expect is taken |
| 16:40:06 | decided: no question to the owner; chart written by .scratch/gen.mjs | - | 14 leaves in ToTickets, 1 in TicketFile |
| 16:40:07 | validate #1 (chart only) | $FSM validate --strict processes | A3/E1/P6: prompts and stand-ins not written yet; no other error |
| 16:41:13 | validate #2, layers #1 (prompts, stand-ins, cases, fixtures) | validate --strict; check.sh --routes --cases --paths-needed | P6 and two D2; routes ok; 6 case findings, one a real gap: a child without its file left the join waiting |
| 16:41:53 | validate #3, layers #2 (fileMissing added; label and tracksLocally set by CheckSetup) | validate --strict; check.sh --routes --cases | valid; both ok |
| 16:42:19 | check run #1: smoke and nine own paths in a scratch copy | smoke.mjs; check.sh | 8 of 10 pass; the quiz repeated the user's words; the smoke had no answers |
| 16:42:43 | validate #4, layers #3 (quiz message, smoke parameters) | same | valid; both ok |
| 16:42:58 | check run #2 | same | 9 of 10 pass; the smoke still had no answers |
| 16:43:08 | validate #5, layers #4 (reports say None for an empty list) | same | valid; both ok |
| 16:43:32 | validate #6, layers #5 (the quiz: one choice per question) | same | valid; both ok |
| 16:43:46 | check runs #3 (smoke) and #4 (own paths), at the same time | same | 10 of 10 pass |
| 16:44:24 | MAPPING.md, lint #1 | check.sh --mapping | ok |

FRICTION: D2 told me to declare `source.md` and `codebase.md` lower although `Draft` reads both: the scope analysis skips a file input with `"required": false` (variables are not skipped). I declared the two files in the root's `outputs` instead of its `cells`; the sequence diagram still lacks these reads.
FRICTION: tables.md shows `scripted/index.ts` without its import line; `"../lib/standins"` is refused (P6), `"../lib/standins.ts"` works.
FRICTION: the prompt asks for the parameters of "one ordinary run", but the shell's smoke takes the first covering route, whatever the parameters say, and a mismatch gives a path with no answers. I read `smoke.mjs` and described that route.
FRICTION: the smoke generator fills every optional text field, so a form whose approval requires an empty text cannot be answered. This was one reason to give the quiz one choice per question; the other is that they are the source's own questions.
FRICTION: a `write` has no list form, so files per item need a child process each, in the shared data (tables.md does not say so).
FRICTION: people.md says a person should not see their own words when their form reopens, but `state.reason` holds them after a send-back by the same form; the message shows only a reason that starts with the re-ask's words.

| 16:45:01 | final: validate #7, layers #6, lint #2; the generator scripts in .scratch/ removed | validate --strict; check.sh --routes --cases --paths-needed; --mapping | valid; ok; ok; 17 crossings NEEDED, as expected |

Totals: 7 validate runs by hand, 6 layer runs, 2 mapping lints, 4 full check runs in scratch copies; wall time 16:35:45 to 16:45:01.
