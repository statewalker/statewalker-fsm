# LOG: A4, s4-code-review-skill

- 20:49:05 start. Read SKILL.md, the source, listed the skill folder.
- 20:49 FRICTION: the task names the skill v20; `SKILL.md` is titled v23 (testing.md v23, `check.sh` comments v20/v21/v23). Followed the folder as it is.
- 20:50 read chart, tables, testing, people, agents, children, outside, shapes (all branches but `waits.md`: the source has no wait or timer), the example, the Newsletter, `docs/data-scopes.md`, `docs/authoring.md` (events tables), `check.sh`, `mapping.mjs`, `standins.ts`.
- 20:51:25 design done.
- 20:51 FRICTION: children.md says a child's root "declares every parameter as an input" so that each agent call sees it, and in the same paragraph that material kept apart goes "only on the leaf that needs it, never on a common ancestor". For the two axes the second wins: parameters are declared on the leaves.
- 20:51 FRICTION: children.md: "what the spawning state declares as inputs is shown to the child", yet every state must declare its reads (D rules), so the spawning state must name both axes' material. The engine (authoring.md, "Where this state sits") leaves out a name the child receives as a parameter: gave the child's parameters the same names, with empty values for the other axis. The skill does not say this.
- 20:53:18 charts written (`CodeReview`, `AxisReview`).
- 20:53 `cli validate --strict` (validate 1, `logs/01-validate.txt`): only A3 and E1-on-rounds, the missing prompts; step 2 done.
- 20:54:56 wrote MAPPING.md, five prompts, stand-ins, cases, `fixtures/setup.sh`; copied `standins.ts`.
- 20:55 `check.sh --mapping` (check 1, `logs/02-check-mapping.txt`): `MAPPING.md: ok`.
- 20:55 `cli validate --strict` (validate 2, `logs/03-validate.txt`): `valid: AxisReview, CodeReview`.
- 20:55 to 21:05 `check.sh` (check 2, `logs/04-check.txt`): 5 rule findings, proof 3/7, `gen-unconfigured` NOT ENDED after 300 s; stopped by hand before the other paths.
- 21:05 FRICTION: a required start parameter with no default (`repo`): the generated paths omit it, `cli run` answers `error: the parameters of CodeReview: parameters.repo is required`, and `check.sh` does not see that line: each such path waits its whole 300 s. testing.md says the generator fills a placeholder (true of the smoke path only). Gave `_params` in `cases.json`, which testing.md names for children only.
- 21:05:36 `check.sh --static` (check 3, `logs/05-check-static.txt`): 5 findings, the other way round.
- 21:05 FRICTION: layer 2 never tries a decision on an optional parameter both ways: with `_params` the absent branch has `NO CASE`, without it the given one. Gave a case per branch in `cases.json` (`CheckTracker`, `CheckPoint`, `PickAxis`).
- 21:05 FRICTION: layer 2 plays a stand-in row without the variables earlier rules `set`: `Pin`'s rule reading `vars.point` in its `set` gave `SET FAILS`. Not a fault of the process; `diffCommand` is now set by the rule that sets `point`, which is also where the source captures it.
- 21:06:13 `check.sh --static` (check 4, `logs/06-check-static.txt`): routes, cases, dataflow ok; CodeReview 7/7 ends, AxisReview 2/3.
- 21:06 FRICTION: the walker (`static.mjs` `simulate`) knows an agent state only by its own `agent` block; an inherited one (which chart and tables.md allow) makes it drop the agent's outputs ("no route to it walks with the data"), and `validate` gives no A3 for it either. Put the block on both leaves.
- 21:06:27 FRICTION: `CHECK_LIMIT=45 check.sh …` (testing.md's own knob) is refused by the session's permissions: ran it without.
- 21:06:27 `check.sh` (check 5, `logs/07-check.txt`): routes, cases, dataflow ok; proof 3/3 and 7/7; smoke PASS (`reported`); four `gen-*` PASS; `walk-incomplete` FAIL (got `reported`).
- 21:07 FRICTION: a path to an end that needs a child to fail its check cannot be generated (`walk-incomplete`: the walk sets the join's children, no stand-in row makes a child end so). Took it over as `own-incomplete`, with a stand-in row for a vague spec.
- 21:07 FRICTION: a hand case inherits the parameters of the generated path files ("a case also starts from the paths' parameters"): the smoke path's placeholder `specPath` broke the case "a file, no path passed". The case now sets `specPath` itself.
- 21:08:53 wrote `own-incomplete`, `own-nospec`, `own-located`, `own-emptydiff`.
- 21:08 `check.sh` (check 6, `logs/08-check.txt`): the own paths and smoke PASS; `walk-unconfigured` FAIL (got `reported`).
- 21:13 FRICTION: with the hand paths present, the shared generator ran past its 240 s limit and wrote no path (it had written four, within its limit, in check 5, and did again in checks 12 and 13); `walk-unconfigured` was then made without the empty `trackerDoc` its route needs. Wrote `own-unconfigured`, `own-notnamed`, `own-badref` for the ends lost.
- 21:13 `check.sh scripted real-issue` (check 7, `logs/09-check-dry-real.txt`): PASS (`reported`), the dry run.
- 21:13:40 `check.sh claude real-issue` (check 8, `logs/10-check-claude-real-issue.txt`), in the background.
- 21:14:01 the real run ended `checkFailed` at `FindSpec`: the agent (haiku) found the spec both times, but returned `specRef` "issue #42" beside `tried[0].ref` "#42", which my rule compared. Process at fault, not the agent: `specRef` is now set by the rule from the one entry found (chart, prompt, stand-ins, cases, MAPPING.md). Log kept as `logs/10-real-issue-run1.txt`.
- 21:14:01 `check.sh` (check 9, `logs/11-check.txt`): started, stopped at once by hand, since the files were about to change.
- 21:14 tried `sed -i` on the stand-ins: refused (only `sed -n` is allowed), nothing changed; used Edit.
- 21:14:53 `check.sh scripted real-issue own-…` (check 10, `logs/12-check-own.txt`): 7 PASS; `own-unconfigured` FAIL, my path named a state by its composite; fixed to `!CheckPoint`.
- 21:14:58 `check.sh claude real-issue` (check 11, `logs/13-check-claude-real-issue.txt`), in the background.
- 21:15:41 the real run: PASS (`reported`), no send-back; read `review.md` (every fault put in the fake reported on its axis) and both reviewers' prompts (each shows only its own material).
- 21:15:45 `check.sh` (check 12, `logs/14-check.txt`): all PASS but `smoke` (expected `reported`, got `unpinned`).
- 21:19 FRICTION: the smoke generator takes start parameters from any path file, `own-*` ones included: adding `own-badref` gave the smoke path `fixedPoint: no-such-branch`, and a path that passed before failed. Took `smoke.json` over, as testing.md says for a wrong guess.
- 21:19:28 `check.sh` (check 13, `logs/15-check.txt`): every path PASS; two AMBIGUOUS lines, contested in RESULT.md.
- 21:23:07 RESULT.md finished. No background command left running.
- (20:51, from the design) FRICTION: people.md sends a declined form to the source's non-success end; the source has only "a bad ref or empty diff should fail here". Merged the three (bad ref, empty diff, no point named) in one end `unpinned`, `status` naming the cause.

## Totals

- `cli validate` attempts by hand: 2 (check.sh also validates on each run).
- `check.sh` attempts: 14 (two `--mapping`, the second after the report, `logs/16-check-mapping.txt`: ok; two `--static`, two scripted on named paths, two with the real agents, six full, two of those stopped by hand).
- Wall time: 20:49:05 to 21:23:07, 34 minutes, most of it in the full checks (10 minutes in the first, waiting on paths that never started).
