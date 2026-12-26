# LOG

Work `F2i2r/s3-triage-skill`. `$K` is `contract.mjs`, `static` is `check.sh --static <work>`. Written at 19:53 from the `date` calls and the numbered outputs of the session, not entry by entry as it went; the entries after it were added as they happened. Times marked ~ lie between two `date` calls.

| time | step | what | command | result |
| --- | --- | --- | --- | --- |
| 19:35:09 | rough | read SKILL.md, the source, both references of F2, the base skill's references, `authoring.md`, `data-scopes.md`, the Proposal, Newsletter and Triage charts | Read | – |
| ~19:39 | rough | root of 12 stubs, `process.json` | static → `logs/01` | 3 errors: a map in a form text (E1, twice), `writeBrief` not in the root's cells (D1) |
| ~19:39 | rough | both fixed | static → `logs/02` | `static: ok`, 8 warnings |
| ~19:39 | contracts | contracts, flows and sequence read off the chart | `$K show` → `logs/03`, `scopes --flows`, `sequence` | rows agree; hand-offs as in the source |
| 19:40:04 | contracts | four questions to the owner | `ask-owner.sh` → `questions.json` | four answers; 2 adds the cell `note` |
| 19:40:39 | contracts | `note` added; `comment.md`, `GLOSSARY.md`, ADRs, `.out-of-scope/` made root outputs; CONTRACTS.md, level 1 | static → `logs/04`, `$K show` → `logs/05` | ok, 8 warnings |
| ~19:41 | contracts | freeze | `$K freeze` | 13 parts |
| 19:43:11 | refine 1 | `Setup`, `Interpret`, `Browse`, `ReadItem`, `Sort`, `AskRole`, `Decide`, `Verify` written in `parts/`, spliced in one batch; prompts | static → `logs/06`, `$K diff` → `logs/07` | 15 errors (A2, D5 for `Browse`, no stand-in samples yet); 4 contract changes |
| ~19:44 | restart 1 | parameters declared on the refined parts and the stubs left; `Apply` without `context.md`; 7 parts re-frozen | `$K diff` → `logs/08`, `$K freeze` | 7 changes, all taken into the contracts |
| 19:47:22 | refine 1, 2 | the five parts of several acts as groups: 16 states in `parts/`, root rewritten with placeholders, 23 splices; prompts, stand-ins | static → `logs/09`, `$K diff` → `logs/10` | P6 (import without `.ts`); contracts unchanged, `STUBS none` |
| ~19:47 | refine 2 | import fixed | static → `logs/11` | 2 errors: `Pick` has no sample, `KeepRejection`'s output pattern; 52 warnings |
| ~19:48 | converge | rules made exhaustive, `cases.json`, 8 hand paths | static --paths → `logs/12` | still searching when the tool moved it to the background |
| 19:51:53 | converge | MAPPING.md, fixtures (fake `gh`, code, two documents) | Write | – |
| 19:52:03 | converge | mapping lint | `check.sh --mapping` | `MAPPING.md: ok` |
| 19:52:10 | converge | the hand paths | `check.sh <work> scripted <8 names>` → `logs/13` | LAYERS FAILED: 3 `NO CASE` that static had not reported |
| 19:52:48 | converge | 4 cases added, `Setup` also refuses an empty label | same → `logs/14` | 8 of 8 PASS |
| ~19:53 | converge | dry run of the real path | `check.sh <work> scripted real-evaluate` → `logs/15` | fails only on the fake's log, as expected of stand-ins |
| ~19:53 | converge | the real agent, in the background | `check.sh <work> claude real-evaluate` → `logs/16` | see below |
| 19:53:17 | converge | the generator stopped (its chart was out of date) and started again in the background | static --paths → `logs/17` | see below |
| 19:53:35 | converge | level 2 in CONTRACTS.md, frozen | `$K diff` → `logs/18`, `logs/20`; `$K show` → `logs/19` | unchanged, `STUBS none` |
| ~19:54 | converge | first real run read | `logs/16`, the job file of `Grill` | FAIL, ended `failed` in `Grill`: the engine kept a malformed `submit_outputs` (FRICTION 11) |
| 19:54:42 | converge | prompts of `Grill`, `Closing`, `List` say how to give variables; real run again | `check.sh <work> claude real-evaluate` → `logs/21` | PASS (`readyForAgent`), about 2 min |
| 19:57:02 | converge | 6 hand paths for the ends left, 5 stand-in rows | Write | – |
| 19:57:09 | converge | all hand paths | `check.sh <work>` → `logs/22` | LAYERS FAILED: a `set` of `ReadItem` fails without `item` |
| 19:57:46 | converge | guard added | same → `logs/23` | 14 of 14 PASS |
| 19:57:54 | converge | final checks | static → `logs/24`, `--mapping`, `$K diff` → `logs/25` | ok, 39 warnings; ok; unchanged |
| 19:58:30 | converge | the fact counts and readings | RESULT.md; generator done → `logs/17` | 414 s; 10 generated, 10 PASS, 46 not generated |
| 20:00:20 | converge | every path on the final chart | `check.sh <work>` → `logs/26`, static → `logs/27`, `--mapping` | LAYERS FAILED: a `set` of `List` fails without `query`, a case the generated rows brought |
| 20:01:12 | converge | guard added | `check.sh <work>` → `logs/28`, static → `logs/29`, `$K diff` → `logs/30` | 24 of 24 PASS; ok; unchanged |
| 20:02:02 | converge | `no-direction` told apart from a generated path | `check.sh <work>` → `logs/31` | 24 of 24 PASS |

## FRICTION

1. FRICTION: `$K` lists a parameter as a read (`param:x`) only when a state declares it as an input, not when a form text or a rule reads `params.x`. `stub.md` says a parameter "needs no declaration", so every part whose agent later declares its parameters shows as `CHANGED`. That was the whole cause of the one restart. Instead: the stubs left were given their parameters as inputs.
2. FRICTION: `extract` and `splice` handle one state for one state. A part that D5 turns into a group cannot be spliced, and D5 did that to all five parts of several acts. Instead: root rewritten with placeholder states, then one splice per state. So no sub-agent either: a sub-agent edits one `parts/<Key>.json`, which a group does not fit.
3. FRICTION: `check.sh --static --paths` took 414 s on 23 states without a line of progress, and reached 4 of the 12 ends: every end that applies a state lies behind an early choice it cannot carry forward. Instead: run in the background, hand paths for the other ends.
4. FRICTION: an optional file input (`"required": false`) disappears from `$K show`, so `Apply` appears not to read `context.md`, while an optional variable stays. Noted in the change log.
5. FRICTION: an agent state with two exits (`itemRead`, `notFound`) must mark its outputs optional, and then every later reader gets a `READ BEFORE WRITE` warning, though the rule of the exit taken tests each output (`has(outputs.x)`). Explained as one class in RESULT.md.
6. FRICTION: `LAYERS FAILED` reports `NO CASE` where static was silent (static also tries the witness route's data), and the first path file's parameters become the defaults of every case, so a decision on a missing parameter loses its case once paths exist. Instead: `cases.json`.
7. FRICTION: `tables.md` shows `play("Draft")` but not the import, which needs the `.ts` extension (P6).
8. FRICTION: an output set by a rule must not be declared on an agent state (A2), but must be on a form or decision; the skill says neither.
9. FRICTION: the step "after each part: diff and static" was done per batch, not per part: 8 leaves, then 15 states. A finding was still easy to place.
10. FRICTION: `CHECK_LIMIT=30`, advised by testing.md, is not covered by this session's permissions (an environment prefix). Instead: the default limit.
11. FRICTION: engine: when a real agent wraps its variables in one `outputs` text on `submit_outputs`, the adapter keeps that call and drops the correct structured result after it (`src/node/cli-agent/adapter.ts:263`, `submitted ?? final.outputs`); the tool does not refuse the wrong shape. With every output optional, the state fails. Instead: the prompts say how to give the variables.
12. FRICTION: new stand-in rows and path answers are new samples for the rule cases, so a layer finding can appear after the chart is finished (twice here). Run the layers again after `--paths`.

## Totals

- validate attempts: 21, all inside `check.sh` (11 static, 10 of paths)
- check.sh attempts: 25 (11 static, one of them stopped; 10 of paths, two with the real agent; 4 `--mapping`, the last after this log was closed)
- contract diffs: 7 (two with changes, the same restart)
- restarts: 1, at the root
- sub-agents used: 0 (the owner's answers and the real runs are calls of the skill's scripts)
- wall time: 19:35:09 to 20:02:02, about 27 min
