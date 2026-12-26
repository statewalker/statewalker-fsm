# LOG

F2i2, scenario s3-triage-skill. Start 18:38:30.

This file was written at 19:03, not entry by entry: the times are the `date` stamps taken during the work and the outputs are those kept in `logs/`. A time marked ~ lies between two stamps.

`$S` is `check.sh --static <work>`, `$C` is `check.sh <work>`, `$K` is `contract.mjs`.

| time | step | what, command | result |
| --- | --- | --- | --- |
| 18:38:30 | read | F2 SKILL.md, stub.md, contracts.md, contract.mjs, ask-owner.sh; base SKILL.md, chart, tables, testing, people, agents, children, outside, shapes; examples Proposal, Newsletter; data-scopes.md, authoring.md; the source | – |
| 18:40:45 | rough | `process.json`, root chart with 14 stubs and the decision `Result` | – |
| ~18:42 | rough | `$S` → logs/01 | static: ok, 15 warnings (14 DECLINE on stubs, 1 read before write in Grill) |
| ~18:42 | contracts | `questions.md`, `ask-owner.sh` | 7 answers (`questions.json`); needs-triage is marked at the start of an evaluation, grilling only after a confirmed verification |
| 18:43:06 | contracts | `$K show`, `scopes --flows` | rows and hand-offs agree |
| ~18:44 | contracts | `Grill`: dropped itemRef, verification.md optional; MAPPING.md, CONTRACTS.md; `$S` → logs/02 | static: ok, 14 DECLINE |
| 18:44:24 | contracts | `$K freeze`, `sequence` | froze 16 parts |
| 18:47:05 | refine level 1 | `parts/*.json`: 14 real parts, `Attention` and `Grill` as composites | – |
| ~18:48 | refine level 2 | ReadItem, Settle, Mark, ConfirmUnusual, AskBrief, Brief, Notes, Closing, Progress in the root; 14 `$K splice`; groups Standing, CheckMove, ConfirmMove, Compose | – |
| 18:48:39 | refine level 2 | `$K diff`, `$S` → logs/03 | 10 changes; 28 errors (13 prompts missing, D2, D5 on Attention) |
| 18:50:43 | restart 1 (root) | parameters declared once as root `inputs`; prompts, stand-ins; `$S` → logs/04, `$K diff` | 2 errors (import path, D2); 8 changes |
| 18:51:24 | restart 1 | rules of Brief and Apply test the optional files; `$S` → logs/05, `$K diff` | 10 errors: no case for `labels`; 3 changes left |
| 18:52:17 | restart 1 | seven hand paths, `has(…)` guards; `$S` → logs/06, `$K show` | 1 error: ReadItem's event equals Discover's |
| ~18:53 | restart 1 | event `gotItems`; labels required in the schema; change log; `$K freeze` | froze 29 parts |
| 18:59:29 | converge | `$S --paths` → logs/07 (377 s) | 12 paths generated, 12 pass, 46 not generated; 1 error: no case for CheckMove:unusual |
| ~19:00 | converge | `processes/cases.json`, four more hand paths, the real path, fixtures; `$S` → logs/08; `--mapping` → logs/09 | static: ok, 10 warnings; mapping lacks `Triage` |
| 19:00:54 | converge | `$C` → logs/10 | LAYERS FAILED: 4 findings (Configured, Pick, ReadItem, Settle) |
| 19:01:20 | converge | cases for them; `--mapping` → logs/11, `$S` → logs/12, `$C` → logs/13 | MAPPING.md: ok; E1: `size()` does not take an object parameter (both) |
| 19:02:13 | converge | `has(params.labels.needsTriage)`; `$S` → logs/14, `$C` → logs/15 | static: ok, 9 warnings; 23 of 23 paths PASS, 1 AMBIGUOUS between two gen-* |
| ~19:02 | converge | dry run `$C scripted real-grilled` → logs/16; `$K diff` | fails only on the fake's log; contracts unchanged, STUBS none |
| 19:02:33 | real agent | `$C claude real-grilled` in the background → logs/17 | – |
| 19:04:46 | real agent | the run ended | PASS real-grilled (readyForAgent), 10 agent calls, no send-back |

## FRICTION

1. FRICTION: the scope analysis does not count a **file** input declared `"required": false` (`scopes.ts`), while SKILL step 5 asks for exactly such files. So `$K diff` reported lost reads (Compose of context.md and grilling.md, Grill of verification.md) and `scopes --flows` misses these hand-offs. Instead: rules of `Brief` and `Apply` name the files they can judge (`"comment.md" in files`), the rest was re-frozen and logged in CONTRACTS.md.
2. FRICTION: step 2 freezes contracts taken from stubs, but a stub names no parameter, and "needs a parameter" counts as a contract change (step 4). Any agent acting outside therefore forces a restart by construction. Instead: parameters declared once as the root's `inputs`; one restart. The skill could say so in stub.md.
3. FRICTION: `--static --paths` took 377 s and generated 12 paths but reached only 4 of the 10 ends it tries; none of the five state-role ends, since it could not solve `Apply`'s record or carry the override's `mode`. The skill warns of early variables, not of the time. Instead: hand paths to those ends; `--paths` was not run again after the last chart edits (two rule guards), the generated paths were (`$C`, logs/15).
4. FRICTION: `--static` said ok where the default `check.sh` stopped with LAYERS FAILED: static retries a rule with the route's data, the layers do not, and the layers take the first path file's `params` as the base for every case. Instead: cases in `processes/cases.json`.
5. FRICTION: following "a file an agent writes is `required: false`" gives READ BEFORE WRITE warnings at every required reader (4; 3 more for optional variables) and two COMPOSITE OUTPUT ones. Explained in RESULT.md.
6. FRICTION: step 3 wants diff and static after each part, but an agent part cannot pass static without its prompt, and a part that becomes a group is not valid until all its members and routes are in. Instead: level 1 and its groups were refined in one pass, then checked. This is a departure from "after each part".
7. FRICTION: contracts.md does not say whether a group may keep the part's key for one of its members. It works (the group's contract wins in `$K`), and was used for Standing, CheckMove, ConfirmMove and Compose; `$K` then shows no contract of its own for that member.
8. FRICTION: `splice` rewrites the whole chart's formatting; `parts/*.json` go stale after later edits in the chart. The chart is the truth.
9. FRICTION: agents.md's dry run asks to try the fake by hand; this session may not run it. The fake was first exercised by the real agent.
10. FRICTION: `index.ts` must import `../lib/standins.ts` with its extension (P6); tables.md does not say so.
11. FRICTION: CEL's `size()` refuses an object parameter, so "every role has a label" is left to the parameter's schema.

## Totals

- validate attempts: 0 alone; 15 inside check.sh (every static, full, dry and real run)
- check.sh attempts: 18 (10 static, one of them with --paths; 3 mapping; 3 full; 1 dry run; 1 real)
- contract diffs: 4 (10, 8, 3, then 0 changes)
- restarts: 1, at the root
- sub-agents used: 0 (the owner's answers came through `ask-owner.sh`, the real run's agents through `check.sh`)
- wall time: 18:38:30 to 19:05:25, 26 min 55 s, of which 377 s in `--static --paths`
