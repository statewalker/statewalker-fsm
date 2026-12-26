# LOG

| time | what | command | result |
| --- | --- | --- | --- |
| 19:46:59 | read the skill, the source, the references, the engine's docs on tables and scopes | | `expectations.md` beside the source looks like the evaluation's key: not opened |
| 19:53:54 | charts written from `.scratch/gen.mjs` | `validate --strict` | valid, first try |
| 19:53:57 | static check | `check.sh --static` | 8 errors: named timer events, `CheckRequest` needs a case |
| 19:55:17 | waits on `timedOut`, `processes/cases.json`, review rules explicit, withdrawal form confirmed by a field | `check.sh --static --witness` | ok, 12 warnings, 33/33 states |
| 19:55:51 | seven trial paths | `.scratch/trial.sh` | stopped on the layers' warnings; `CHECK_LAYERS=0` from here |
| 19:56:12 | trial paths | `.scratch/trial.sh` | 5 of 7: a returned form does not show its note |
| 19:56:34 | notes carried in `returnNote`, `changeNotes` | both checks | E1, an escape slip |
| 19:56:46 | fixed | both checks | 7 of 7; static ok |
| 19:58:24 | generator tried on two copies; date formula counted | `check.sh --static --paths` (one with `--smoke`) | 12 generated, 6 pass; 3 generated without samples; formula right |
| 19:59:02 | `Escalate` and `ReviewWelcome` show why they ask again | both checks | 7 of 7; static ok |
| 19:59:56 | `MAPPING.md`; two more trial paths | `check.sh --mapping`, trial | ok; 8 of 9, one path answers a form being replaced |
| 20:00:19 | that path reordered | both checks, `validate --strict`, `sequence` | still racing; static ok, valid |
| 20:00:39 | split into two paths | trial | 10 of 10 |
| 20:01:20 | `RESULT.md`, last check | `check.sh --static`, `--mapping` | ok, 12 warnings; ok |

FRICTION: `waits.md` offers `at: { "order.dueAt": "due" }`, but the static check's rule layer reports such an event on a table leaf as `NO CASE` and drops all behind it. Used `timedOut`, although the skill keeps that name for failures of the run.
FRICTION: `chart.md` says a send-back's reason reaches the state it returns to. A table form shows it by itself only on the engine's own `reask`; other loops need a variable or `${state.reason}`.
FRICTION: a rule or `set` with `timestamp(` or `state.enteredAt` is refused as impure, even on a stored date. Computed in a `write` on entry instead.
FRICTION: `check.sh <work>` stops on findings that `--static` calls warnings, so the trial paths need `CHECK_LAYERS=0`.
FRICTION: no scripted path can wait for a date, and the skill gives no way to shorten a wait to a calendar date. Used a past start date with `confirmDays` -20000.

Totals: validate by hand 2; `check.sh --static` 7 here and 2 with `--paths` on copies; `--mapping` 2; trial runs 8; wall time 14 min 21 s.
