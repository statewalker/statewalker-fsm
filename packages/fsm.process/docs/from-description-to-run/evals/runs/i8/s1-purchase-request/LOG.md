# LOG: eval i8 s1-purchase-request

Start: 10:10:25

| time | action | command | result |
| --- | --- | --- | --- |
| 10:10:25 | Installed dependencies | `pnpm install` | done in 3.5s (2 bin-link warnings for apps, harmless) |
| 10:10:25 | Read SKILL.md | `cat .claude/skills/fsm-process-from-description/SKILL.md` | 6 steps, 6 engine rules |
| 10:10:25 | Read source | `cat evals/scenarios/s1-purchase-request/source.md` | 5 numbered steps, 2 ends (ordered, rejected) |
| 10:11:10 | Read references | `cat reference/{chart,patterns,code,testing}.md scripts/check.sh` | read all four + check.sh |
| 10:11:10 | Read example Talk process | `cat example/processes/Talk/* example/paths/*` | same shape as this source (send back, threshold) |
| 10:11:40 | Wrote MAPPING.md (stages, ends, loops, people, resources, Goals) | Write MAPPING.md | 1 process, 7 leaves, 2 ends, 4 loops |
| 10:12:06 | Wrote process.json + process.fsm.json, validated chart (step 2) | `$FSM validate processes` → logs/01-validate-chart.txt | only P1 (no triggers yet), as the skill expects |
| 10:12:38 | Wrote triggers + handlers (step 4), validated | `$FSM validate processes` → logs/02-validate-code.txt | `valid: PurchaseRequest`, no warnings |
| 10:13:20 | Wrote 15 path files (step 5): every end, loop, decline, boundary | Write paths/*.json | 8 end `ordered`, 7 end `rejected` |
| 10:13:55 | Ran every path | `CHECK_LIMIT=90 check.sh .` → logs/03-check.txt | validate ok, build ok, 15/15 PASS, no AMBIGUOUS |
| 10:14:00 | Read trace.mjs to see how `forms` is checked | `grep -n forms scripts/trace.mjs` | one text per form key, matched against message + JSON of the default |
| 10:14:05 | Tightened `sendback-same-twice`: `request#3` now checks the pre-filled default (`"item":"Headset"`) | sed on the path file | — |
| 10:14:14 | Deliberate negative sanity path (wrong vars/route) to prove checks can fail; deleted afterwards | `check.sh . zz-sanity` → logs/04-check-sanity-negative.txt | FAIL as intended |
| 10:14:52 | Ran every path again | `check.sh .` → logs/05-check.txt | 15/15 PASS, no AMBIGUOUS |
| 10:15:16 | Wrote RESULT.md (step 6); step 5b: none (no agent states) | Write RESULT.md | — |

## FRICTION

- FRICTION: Ends are root *events*, and SKILL/chart.md say each event names one fact, but patterns.md sends a requester's or purchaser's decline to "the source's end that is not a success" (`rejected`). The skill does not say how a fact like "withdrawn" ends the root on `rejected`. Did instead: the leaf sends its own fact (`withdrawn`, `notOrdered`) into a pass-through leaf `Rejected` that sends `rejected` (the "one small leaf" pattern from chart.md, used at the root).
- FRICTION: The skill is silent on whether the engine enforces a form's `schema` (`minLength`, `minimum`) on answers. An `orderNumber` of `" "` and an `amountEur` of `0` reached the triggers. Did instead: re-checked every field in the triggers and added "asked until given" loops (`unusable`, `unclear`, `noOrderNumber`), each with a path.
- FRICTION: Step 5 asks for "one [path] that repeats each loop a person drives with exactly the same answer". It is unclear whether the asked-until-given loops (patterns.md says they are loops) also need a same-answer path. Did instead: a same-answer-twice path only for the send-back loop (`sendback-same-twice`), and one bad-answer-once path for each asked-until-given loop.
- FRICTION: A `forms` check holds one text per key (`files` takes an array), so the message (the manager's question) and the pre-filled value of the same form opening cannot both be checked. Did instead: checked the question on `request#2` and the pre-fill on `request#3`.
- FRICTION: chart.md says to route engine events (`failed`, `timedOut`) in every leaf's parent, and `validate` warns (M1, M6) when they are not routed. For a process with only forms and data decisions, it did not warn, and the skill does not say that routing them is unnecessary there. Did instead: did not route them, noted it in RESULT.md.
- FRICTION (minor): `pnpm install` warns about two bin links in `apps/` (dist not built). It does not affect this work.

## Totals

- validate attempts: 2 direct (`logs/01`, `logs/02`) + 3 inside check.sh = 5
- check.sh attempts: 3 (2 full runs, 1 deliberate negative single-path run)
- run attempts outside check.sh: 0
- wall time: 10:10:25 → 10:15:35, first push (about 5 min)
