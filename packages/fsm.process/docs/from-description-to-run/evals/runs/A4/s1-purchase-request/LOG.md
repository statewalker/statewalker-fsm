# LOG: A4, s1-purchase-request

This file was written near the end of the session, not entry by entry. Times without `~` are `date` readings taken during the work; those with `~` fall between two readings.

`<check>` is `<skill>/scripts/check.sh`; `<work>` is this folder.

| time | action | command | result |
| --- | --- | --- | --- |
| 20:36:47 | start; read SKILL.md and the source | Read | a purchase request: requester, manager, finance, order; two ends |
| ~20:36–20:37 | read chart.md, tables.md, testing.md, people.md, shapes.md, the example, check.sh, mapping.mjs; part of outside.md | Read, `cat`, `sed -n` | no agent, child, wait or outside system, so agents.md, children.md and waits.md were not read |
| 20:37:16 | read authoring.md "Events tables"; looked up addressees and `hasRole` in `src/` | Read, Grep | locally the one user holds every role |
| ~20:37–20:38 | wrote `.gitignore`, `process.json`, `process.fsm.json`, `MAPPING.md`, `processes/cases.json` | Write | five leaves, two ends, 4 rule cases |
| 20:38:25 | validate 1 | `cli.mjs validate --strict <work>/processes` | `valid: PurchaseRequest` (`logs/01-validate.txt`) |
| ~20:38:28 | check 1, mapping lint | `<check> --mapping <work>` | `MAPPING.md: ok` (`logs/02-check-mapping.txt`) |
| 20:38:30 | check 2, full | `<check> <work>` | all layers ok, 12 paths PASS (`logs/03-check-full.txt`); ended 20:39:27 |
| ~20:39:30 | read smoke.txt, proof.md, sequence.md, gen-ordered-4.txt | `cat`, `grep` | forms read well, but the manager's said "edited it" of a request that may be unchanged |
| 20:39:39 | reworded that message | Edit | "submitted it again after your question" |
| ~20:39:40 | check 3, full, in the background | `<check> <work>` | layers ok, 11 generated paths PASS, then `check.sh: line 203: syntax error` before the smoke line (`logs/04-check-full.txt`); see the first FRICTION |
| ~20:39–20:40 | wrote RESULT.md; compared its table with the routes of the generated runs | Write, `grep` | they match |

No real run: the process has no agent state (SKILL step 5b, "none: no agent states").
| 20:40:40 | read check 3's end; looked at the skill scripts' times | `tail`, `ls`, `sed -n` | `check.sh` had been rewritten during the run; my rewording also lacked a space before the question |
| ~20:40:45 | put the question on its own line | Edit | shown correctly in the next smoke run |
| ~20:40:46 | check 4, full | `<check> <work>` | all layers ok, 12 paths PASS (`logs/05-check-full.txt`) |
| 20:41:34 | end of the checks; finished LOG.md and RESULT.md | Edit | done |

## Friction

- FRICTION: the skill changed during the session. `static.mjs` was modified at 20:39:46 and `check.sh` at 20:40:08, by someone other than this session, while check 3 was running. Bash reads a script as it runs it, so check 3 died with a syntax error, and `tee` hid its exit code (0). Reran everything with the new scripts (check 4). Check 2 used the earlier versions, so the runs of this session did not all use one version of the skill.

- FRICTION: version. The task names skill v20; SKILL.md and testing.md say v23, check.sh's comments mix v20, v21 and v23, and the example's smoke.json says v20. Followed the files as they are.
- FRICTION: declines after an approval. people.md sends a declined order form to the source's non-success end "even when that end names an act nobody did", so an approved request nobody orders ends as `rejected`. The source says a request is rejected when someone rejects it. Followed the rule, with `status` "not ordered" telling the cases apart, and recorded it as an assumption.
- FRICTION: `unproved … FinanceReview:reask`. The engine adds a `reask` transition to every form leaf whose rules test an answer; on an approval form whose three outcomes each have a rule it can never be taken. The check reports it as "not generated" and "unproved", and testing.md mentions neither line. Contested in RESULT.md.
- FRICTION: `creates: true`. chart.md asks for it on "the one state that first produces a cell" and does not say what to do with a variable several exits write (`status`). Declared it in the root's `outputs` with no `creates`; validate accepts that.
- FRICTION: Cast and roles. The skill does not say whether an ask's `addressee.roles` should use the Cast's names, nor whether a local scripted run may answer such a form. Read `src/core/adapters.ts`: the local user has every role. Used the Cast's names.
- FRICTION: generated form text. The smoke path fills fields from their descriptions, so the question reads "Smoke test: Only when you send the request back: …". Harmless, but harder to read as "what a person would see".
- FRICTION: number types. tables.md covers `integer` as CEL `int` and says nothing on `number`. Made both the amount and the threshold `number`; cases for 1000 and 1000.01 pass.

## Totals

- validate attempts: 1 on its own (each full check also validates)
- check.sh attempts: 4 (1 `--mapping`, 3 full, one of them broken by the script's change)
- wall time: 20:36:47 to 20:41:34, 4 min 47 s, plus the last edits of LOG.md and RESULT.md
