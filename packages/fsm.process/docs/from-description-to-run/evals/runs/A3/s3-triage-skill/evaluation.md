# Evaluation: A3 / s3-triage-skill (alternative A, skill v22)

The evaluator reran everything on copies under `/tmp/claude-0/s/950942491383/scratchpad/eval/A3/eval/s3-triage-skill/`, using a frozen copy of the v22 scripts (`…/scripts`) and `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`:

- copy `a`: full `check.sh`, then copy `b`: full `check.sh` (one after the other);
- copy `c`: `check.sh c claude real-triage-42` (C9), run detached and polled.

**Total: 22 / 24. C9: pass.**

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `logs/check/validate.txt` (a): `valid: Triage`, with no `error` or `warning` line under `--strict`. `build.txt`: `Triage 959770…`. check.sh: `validate: ok; build: ok`. |
| C2 | 3 | All 23 scripted paths `PASS` on both copies (see the table below). Every end the expectations name is run by a path: ready-for-agent (`smoke`, `own-override-brief`), ready-for-human (`own-readyForHuman`), wontfix (`own-closedImplemented`, `own-closedRejected`), needs-info (`own-needsInfo`, a resumed item). Also run: needs-triage, `incomplete`, `unconfigured`, `listed`, `nothingWaiting`, `answered`, `unmatched`, `cancelled`. |
| C3 | 3 | MAPPING.md covers every section of the source: invocation, the three buckets with PR tagging and the external filter, conflict flagging, the five steps of "Triage a specific issue", the quick override with its confirmation and brief question, the needs-info template, resuming. The chart matches MAPPING.md, state for state. The added pieces are marked as assumptions with reasons: `AskWhy` (needed by "the comment depending on *why*"), `unmatched`, and `cancelled` for declined forms. `disable-model-invocation` is out of scope as part of the source's own runtime. |
| C4 | 2 | People are `asks` (9 forms), decisions are data-only tables (7), and agent work is prompts with stand-ins and the right tools. The tracker is reached through `gh` against a fake (`fixtures/bin/gh`); the disclaimer is a rule on `comment.md`. No children or waits are needed. Gaps: an 18-state flat root (see Hierarchy below), and the reporter's reply has no in-run person. |
| C5 | 2 | Descriptions are imperatives, events name one fact ("The decision read the state as needs-info."), and the composite goals are traced to their children (MAPPING.md, Goals). Minor gaps: `AnswerRound`'s description is not an imperative ("The maintainer answers the round of questions."), and `Prepare`'s outcome is not a checkable fact ("The decision reads outcome, why, mode, wantsBrief and the progress made: …"). |
| C6 | 3 | There is no trigger or handler code. `scripted/index.ts` imports only `../lib/standins.ts`, which is byte-identical to the skill's `scripts/standins.ts` (`diff` → SAME). Every agent loop is bounded (`revise` → `checkFailed`; Apply `revise` → `incomplete`). The unbounded grilling loop has a person in it. The rules are pure CEL. The one `RULE SET FAILS` (Grill:shaped with `resolved=""`) arises only from generated cases; on every real route `Gather` sets `resolved` as a list (`dataflow: ok`), and RESULT.md contests the finding with that reason. |
| C7 | 3 | Copies a and b: all 23 paths end the same way, each with 1 instance, and the md5 of every `data/` file matches path for path (`same=23 diff=`). |
| C8 | 3 | LOG.md: 1 direct `validate --strict` and 8 `check.sh` runs, about 23 minutes (metrics.json `wallSec` 1103, `costUsd` 7.42). One near dead end: the session read a stale `real-reject-7.txt` and noticed within the minute. No rework. |
| C9 | pass | `check.sh c claude real-triage-42` → `PASS real-triage-42 (readyForAgent)`, with 9 claude jobs (Interpret, ReadItem, Gather, Recommend, Verify, Grill ×2, Compose, Apply). |

## C2 in detail

Rerun on copy a, then copy b (identical):

```
PASS gen-answered (answered)          PASS own-closedImplemented (closedImplemented)
PASS gen-cancelled-1..6 (cancelled)   PASS own-closedRejected (closedRejected)
PASS gen-listed-1,2 (listed)          PASS own-incomplete (incomplete)
PASS gen-nothingWaiting               PASS own-needsInfo (needsInfo)
PASS gen-unmatched-1..4 (unmatched)   PASS own-needsTriage (needsTriage)
PASS walk-unconfigured                PASS own-override-brief (readyForAgent)
PASS smoke (readyForAgent)            PASS own-readyForHuman (readyForHuman)
EXIT 0
```

| Kind | What | Run by a path, or proved by the layers only |
| --- | --- | --- |
| End | `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `closedImplemented`, `closedRejected`, `incomplete` | Run, but only by the hand-written `own-*` paths and `smoke`. The proof marks all seven "no route to it walks with the data" (`logs/check/proof.md`: "the shortest breaks at Route:stateGiven"). |
| End | `unconfigured`, `listed`, `nothingWaiting`, `answered`, `unmatched`, `cancelled` | Run by generated paths (`gen-*`, `walk-unconfigured`). |
| End | `checkFailed`, `failed` | Proved by the layers only (engine events). |
| Loop | Grilling round (`Grill` ↔ `AnswerRound`) | Run (`smoke`, real `real-triage-42`). |
| Loop | Unusual move re-chosen | Run (`own-needsTriage`, `ConfirmUnusual:changed`). |
| Loop | Comment sent back | Run (`own-closedRejected`, `ConfirmPlan:sentBack`). |
| Loop | Apply `revise` | Run (`own-incomplete`). |
| Loop | The other agents' `revise`/`checkFailed`, a second `Decide:grillingDue` after `Grill:shaped`, and the reasks of `Direct` and `Decide` | Proved by routes only ("34 of 94 pair(s) no path's trace takes"). |

The needs-info loop in the source ("returns to `needs-triage` once the reporter replies") is modelled across runs. The run ends on `needsInfo`; a later run finds the item in bucket 3, and `Gather` reads `openQuestions` while `CheckMove` counts a replied item as needs-triage. `own-needsInfo` exercises the resumed item. This is acceptable under the expectations' "needs-info (waiting/closed)".

**The path checks themselves.** No `AMBIGUOUS` line was printed. Each `own-*` path pins its distinct route segment, for example `own-needsTriage` pins `ConfirmUnusual:reask`, `ConfirmUnusual:changed` and `Prepare:silent`, and `own-closedRejected` pins `ConfirmPlan:sentBack`. Each also pins a file fact (`plan.md` "Knowledge base: nothing" for closedImplemented; `overview.md` "- #23 [PR] …" for readyForHuman). Weak spots:

- `own-incomplete` has no `files` or `vars` check (for example on `status`), so it pins only its route.
- The scripted wontfix paths check `plan.md` "Close: yes" but not that the item was actually closed; only the real path checks the fake's `log.jsonl`.
- The generated `gen-cancelled-*` paths carry placeholder vars (`"implementedAt": "x"`), which are true by construction and tell nothing.

## C4: hierarchy, tiers, context

**Hierarchy.** There are two composites, and both are real regions with one purpose. Each has a description, an outcome and declared `outputs`:

- `Attention`: outputs `overview.md` and `number`; cell `items`.
- `Evaluate`: outputs `gathered.md`, `verification.md`, `outcome`, `why`, `words`, `category`, `implementedAt`, `rejections`, `resolved`, `verification`, `codePath`; cells include `recommendation.md`, `questions`, `answers`.

Outputs flow up from the leaves that write them. The closing phase (`CheckMove` through `Settle`, ten states) stays flat at the root, because D5 refused it as a composite (MAPPING.md: "6 cells shared, 19 crossing"). This leaves 18 direct root states, the pattern chart.md itself warns about (A1 s3).

**Context the agents receive.** The prompts give each agent state its ancestors' descriptions and inputs, not hand-written text. Grill (inside Evaluate), from `a/.home/smoke/runs/…/jobs/agent.Grill.1.json`:

> Where this state sits
> - Process Triage — Move issues and external pull requests of the project tracker through the triage roles, as the maintainer asks. Expected outcome: When an item was triaged: …
> - Inside Triage › Evaluate — Evaluate one issue or pull request with the maintainer: gather its context, recommend, verify the claim, grill it into shape when needed. Expected outcome: When the maintainer decided: …
>   - variable `number` = 42 — The item's number. …

Compose, at the root, gets only the line "- Process Triage — …", followed by its own inputs. That is enough here because its inputs are explicit, but it shows what the missing closing-phase composite costs.

**Agent tiers and efforts.** Every agent state has a tier and an effort, its own or inherited; no state has a vendor `agent.model`.

| State | Tier / effort | Fit |
| --- | --- | --- |
| Interpret | small / low | Routing the request: fits. |
| Collect | small / low | Querying the tracker: fits. |
| AnswerQuestion | small / low | Listing items: fits. |
| ReadItem | small / low | Reading labels: fits. |
| Gather | normal / medium (from the root) | Codebase search by concept: fits. |
| Recommend | normal / medium (from the root) | Judging: fits. |
| Verify | normal / medium (from the root) | Reproducing a bug or running tests: fits. |
| Grill | big / high | Domain modelling, glossary and ADR edits: fits. |
| Compose | normal / medium (from the root) | Writing against rules: fits. |
| Apply | small / low | Mechanical `gh` calls: fits. |

None of these is a fault.

**Tools.** Every state that writes a file has `Write` (`Gather`, `Recommend`, `Verify`, `Compose`, `AnswerQuestion`). `Grill` has `Edit`, `Write` and `Skill`. `Apply` copies `rejection.md` into the checkout with Bash, which its prompt describes.

## Expectations

- **Roles as ends and decisions, not label states:** met. `Settle` ends on one end per state role, and `CheckMove` judges transitions against `constants.moves`.
- **Agent work and people:** met. Categorising (`Recommend`), verifying (`Verify`) and the brief (`Compose`) are agent states. The maintainer's decisions are forms. The reporter's answers happen across runs, not in one (see C2).
- **Outside systems:** met. They go through a fake `gh` with a server log, `comment.md` carries the disclaimer under a `startsWith` rule, and RESULT.md records the gaps: the GitHub-only narrowing, and that checkout changes are never committed.
- **PR branch:** met. It appears as the parameters `prsInScope` and `externalRule`, a variable `kind` with per-prompt deltas, and a PR item in the fixtures. No PR was run by a real agent (RESULT.md says so).
- **Ends:** met. ready-for-agent, ready-for-human, wontfix (two ends) and needs-info are all present and all run.

## C9 in detail

`check-c-claude.out`:

```
PASS real-triage-42 (readyForAgent)
  agent agent.Apply.1.json: claude … agent.Verify.1.json: claude   (9 jobs)
  not run by a real agent here: AnswerQuestion Collect
```

What the agents wrote, checked against the outcomes:

- **`verification.md`:** "**Result: confirmed.**" The agent ran `npm test` on a clone and a script showing that `lineTotal` with quantity 10 returns 5000 where 4500 is expected. It names the cause, `quantity > BULK_QUANTITY` in `src/cart.js`.
- **`comment.md`:** starts with `> *This was generated by AI during triage.*`, then `## Agent Brief` with current and desired behaviour, the key interfaces (`lineTotal`), acceptance criteria at 9, 10 and 11 units, and an out-of-scope list. It also notes that the glossary edit was not committed.
- **The fake tracker's log:** one `comment` on #42 and one `edit` to labels `["kind: bug","triage: agent"]`. There is no `close`, as expected for ready-for-agent.
- **The checkout:** `git diff` shows `GLOSSARY.md` with the new term "Bulk line" and the refined "Bulk discount".

The run ended as expected.

## Findings

1. **skill, high: the static prover and generator give up on the shortest route.** `scripts/static.mjs` and `scripts/shared/smoke.mjs` walk only the shortest covering route and stop when an earlier agent variable rules it out (`Interpret:named` + `Route:stateGiven`). Seven of 15 ends are then left unproved, and no generated path reaches any domain end. The session had to hand-write 7 paths against SKILL.md step 5. LOG.md: "FRICTION: no generator reaches any of the six ends the source names … a rule case cannot help, though the message suggests one. testing.md also says "Write no path files by hand"."
   **Fix:** try the next covering routes, or search over the values the stand-in rows set (here `Interpret:override` walks). Name the blocking variable in the message instead of suggesting a case in `cases.json`. Let SKILL.md step 5 and testing.md sanction hand-written paths for ends reported "not generated".
2. **skill, medium: the evaluators disagree on hand cases and templates.** `scripts/shared/cases.mjs:533` ignores a hand case's `outputs`, while `scripts/cases.mjs:538` reads it, which produced seven false `CASE FAILS`. The static walk also does not fill `{{inputs.x}}` in stand-in rows, though tables.md offers the templates. LOG.md: "FRICTION: a rule case's "outputs" key, which testing.md gives first, is read by the skill's cases.mjs and ignored by its shared/cases.mjs".
   **Fix:** merge `c.outputs` into the vars in `shared/cases.mjs`, and fill the templates in the walk, or document the limit in tables.md.
3. **skill, medium: chart.md's grouping advice dead-ends on D5.** chart.md asks for composites in a root of more than about eight states; D5 refused the closing phase, and the fallback gave an 18-state root whose closing agents see only the root's context. LOG.md: "FRICTION: chart.md says to group a root of more than about eight states into composites; D5 then refused `Finish` (6 cells shared, 19 crossing)."
   **Fix:** add a recipe to chart.md: declare the phase's reads as the composite's `inputs` and move the cells only it uses (`comment.md`, `plan.md`, `wantsBrief`, `composed`, `kbPath`) into its `cells`. Make D5 list the crossing cells.
4. **skill, low: the generator rewrites the session's file and runs silently.** `shared/smoke.mjs:756` rewrites the session's `scripted/standins.json`, and the full check runs for more than 2 minutes printing nothing. LOG.md: "FRICTION: that generator rewrites `processes/Triage/scripted/standins.json`, my source file".
   **Fix:** write the generated rows to a separate file the player merges in, or document the rewrite. Print progress.
5. **engine, low: D2 counts optional inputs unevenly.** A leaf's optional variable input counts as a read (`src/definitions/scopes.ts:453`), but an optional file input does not (`:456`). D2 therefore misreported `gathered.md`, `verification.md` and `rejection.md`.
   **Fix:** use `f.required !== false || node.isLeaf`, or document the difference.
6. **skill, low: stale logs during real-agent runs.** During a `check.sh … claude a b` run, `logs/check/<b>.txt` keeps the previous scripted run's end line until `b` starts. The session misread it ("read logs/check/real-reject-7.txt as the real run's; it was the scripted dry run's").
   **Fix:** truncate every named path's log before the first path starts.
7. **scenario, low: the reporter's role is ambiguous.** expectations.md lists "the reporter's answers (needs-info loop)" among the people, but also accepts a needs-info end.
   **Fix:** say whether a cross-run resume is enough.
